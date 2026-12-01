package com.vault.personal;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.widget.Toast;
import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.regex.Pattern;
import org.json.JSONException;

public class ShareActivity extends Activity {

    private static final int MAX_TITLE = 500;
    private static final int MAX_TEXT = 8000;
    private static final Pattern LINK = Pattern.compile("\\b(?:https?://|www\\.)\\S+", Pattern.CASE_INSENSITIVE);

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        int message;
        try {
            message = save(getIntent());
        } catch (GeneralSecurityException | IOException | JSONException | RuntimeException error) {
            message = R.string.share_failed;
        }
        Toast.makeText(getApplicationContext(), message, Toast.LENGTH_SHORT).show();
        finish();
    }

    private int save(Intent intent) throws GeneralSecurityException, IOException, JSONException {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return R.string.share_no_link;
        String title = read(intent, Intent.EXTRA_SUBJECT, MAX_TITLE);
        if (title.isEmpty()) title = read(intent, Intent.EXTRA_TITLE, MAX_TITLE);
        String text = read(intent, Intent.EXTRA_TEXT, MAX_TEXT);
        if (!LINK.matcher(text).find() && !LINK.matcher(title).find()) return R.string.share_no_link;
        new ShareQueue(this).add(title, text);
        return R.string.share_saved;
    }

    private static String read(Intent intent, String extra, int max) {
        CharSequence value = intent.getCharSequenceExtra(extra);
        if (value == null) return "";
        String text = value.toString().trim();
        return text.length() > max ? text.substring(0, max) : text;
    }
}
