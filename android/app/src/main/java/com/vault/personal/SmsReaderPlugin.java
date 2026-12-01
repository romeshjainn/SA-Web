package com.vault.personal;

import android.Manifest;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.Settings;
import android.provider.Telephony;
import com.getcapacitor.Bridge;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

@CapacitorPlugin(name = "SmsReader", permissions = { @Permission(alias = "sms", strings = { Manifest.permission.READ_SMS }) })
public class SmsReaderPlugin extends Plugin {

    private static final int MAX_LIMIT = 500;
    private static final long MAX_LOOKBACK_MS = 90L * 24 * 60 * 60 * 1000;

    @PluginMethod
    public void readMessages(PluginCall call) {
        getBridge().executeOnMainThread(() -> {
            if (!isVaultPage(getBridge())) {
                call.reject("Not available on this page", "forbidden");
                return;
            }
            if (getPermissionState("sms") != PermissionState.GRANTED) {
                call.reject("SMS permission is not granted", "permission");
                return;
            }
            getBridge().execute(() -> query(call));
        });
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getContext().getPackageName(), null));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    static boolean isVaultPage(Bridge bridge) {
        String url = bridge.getWebView().getUrl();
        String configured = bridge.getServerUrl();
        if (url == null || configured == null) return false;
        Uri page = Uri.parse(url);
        Uri app = Uri.parse(configured);
        if (!"https".equals(page.getScheme()) || page.getHost() == null || !page.getHost().equals(app.getHost())) return false;
        if (page.getPort() != app.getPort()) return false;
        String path = page.getPath() == null ? "" : page.getPath();
        return !path.equals("/s") && !path.startsWith("/s/");
    }

    private void query(PluginCall call) {
        long now = System.currentTimeMillis();
        long until = Math.min(longOf(call, "until", now), now);
        long since = Math.max(longOf(call, "since", now), now - MAX_LOOKBACK_MS);
        int limit = Math.max(1, Math.min(call.getInt("limit", 200), MAX_LIMIT));

        JSArray messages = new JSArray();
        long last = since;
        boolean hasMore = false;
        String[] columns = { Telephony.Sms.ADDRESS, Telephony.Sms.BODY, Telephony.Sms.DATE };
        String where = Telephony.Sms.DATE + " >= ? AND " + Telephony.Sms.DATE + " <= ?";
        String[] args = { String.valueOf(since), String.valueOf(until) };
        try (
            Cursor cursor = getContext()
                .getContentResolver()
                .query(Telephony.Sms.Inbox.CONTENT_URI, columns, where, args, Telephony.Sms.DATE + " ASC")
        ) {
            if (cursor == null) {
                call.reject("The SMS inbox could not be read", "unavailable");
                return;
            }
            while (cursor.moveToNext()) {
                long date = cursor.getLong(2);
                if (messages.length() >= limit && date != last) {
                    hasMore = true;
                    break;
                }
                last = date;
                String address = cursor.getString(0);
                if (!BankSmsFilter.isBankSender(address)) continue;
                String body = cursor.getString(1);
                if (!BankSmsFilter.isRelevant(address, body)) continue;
                JSObject message = new JSObject();
                message.put("address", address);
                message.put("body", body);
                message.put("date", date);
                messages.put(message);
            }
        } catch (SecurityException error) {
            call.reject("SMS permission is not granted", "permission");
            return;
        } catch (RuntimeException error) {
            call.reject("The SMS inbox could not be read", "unavailable");
            return;
        }

        JSObject result = new JSObject();
        result.put("messages", messages);
        result.put("hasMore", hasMore);
        result.put("next", hasMore ? last + 1 : until);
        call.resolve(result);
    }

    private static long longOf(PluginCall call, String key, long fallback) {
        Object value = call.getData().opt(key);
        return value instanceof Number ? ((Number) value).longValue() : fallback;
    }
}
