package com.vault.personal;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONException;
import org.json.JSONObject;

@CapacitorPlugin(name = "ShareInbox")
public class ShareInboxPlugin extends Plugin {

    @PluginMethod
    public void list(PluginCall call) {
        run(call, (queue) -> {
            JSArray items = new JSArray();
            for (JSONObject entry : queue.list()) items.put(entry);
            JSObject result = new JSObject();
            result.put("items", items);
            return result;
        });
    }

    @PluginMethod
    public void remove(PluginCall call) {
        run(call, (queue) -> {
            JSArray values = call.getArray("ids", new JSArray());
            List<String> ids = new ArrayList<>();
            for (int index = 0; index < values.length(); index++) ids.add(values.getString(index));
            queue.remove(ids);
            return new JSObject();
        });
    }

    @PluginMethod
    public void clear(PluginCall call) {
        run(call, (queue) -> {
            queue.clear();
            return new JSObject();
        });
    }

    private interface Task {
        JSObject apply(ShareQueue queue) throws GeneralSecurityException, IOException, JSONException;
    }

    private void run(PluginCall call, Task task) {
        getBridge().executeOnMainThread(() -> {
            if (!SmsReaderPlugin.isVaultPage(getBridge())) {
                call.reject("Not available on this page", "forbidden");
                return;
            }
            getBridge().execute(() -> {
                try {
                    call.resolve(task.apply(new ShareQueue(getContext())));
                } catch (GeneralSecurityException | IOException | JSONException | RuntimeException error) {
                    call.reject("Shared links could not be read", "unavailable");
                }
            });
        });
    }
}
