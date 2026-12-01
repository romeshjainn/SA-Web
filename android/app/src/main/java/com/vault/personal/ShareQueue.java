package com.vault.personal;

import android.content.Context;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import java.io.DataInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;
import javax.crypto.AEADBadTagException;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONException;
import org.json.JSONObject;

final class ShareQueue {

    private static final String KEY_ALIAS = "vault_share_inbox";
    private static final String TRANSFORMATION = "AES/GCM/NoPadding";
    private static final int IV_LENGTH = 12;
    private static final int MAX_ENTRIES = 500;
    private static final Pattern ID = Pattern.compile("^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$");

    private final File directory;

    ShareQueue(Context context) {
        directory = new File(context.getNoBackupFilesDir(), "share-inbox");
    }

    void add(String title, String text) throws GeneralSecurityException, IOException, JSONException {
        synchronized (ShareQueue.class) {
            if (!directory.isDirectory() && !directory.mkdirs()) throw new IOException("Share inbox is unavailable");
            if (files().size() >= MAX_ENTRIES) throw new IOException("Share inbox is full");
            String id = UUID.randomUUID().toString();
            JSONObject entry = new JSONObject();
            entry.put("id", id);
            entry.put("title", title);
            entry.put("text", text);
            entry.put("at", System.currentTimeMillis());

            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.ENCRYPT_MODE, key());
            cipher.updateAAD(id.getBytes(StandardCharsets.UTF_8));
            byte[] sealed = cipher.doFinal(entry.toString().getBytes(StandardCharsets.UTF_8));

            File pending = new File(directory, id + ".tmp");
            try (FileOutputStream output = new FileOutputStream(pending)) {
                output.write(cipher.getIV());
                output.write(sealed);
                output.getFD().sync();
            }
            if (!pending.renameTo(new File(directory, id))) {
                pending.delete();
                throw new IOException("Share could not be stored");
            }
        }
    }

    List<JSONObject> list() throws GeneralSecurityException, IOException {
        synchronized (ShareQueue.class) {
            List<JSONObject> entries = new ArrayList<>();
            List<File> files = files();
            if (files.isEmpty()) return entries;
            SecretKey key = key();
            for (File file : files) {
                try {
                    entries.add(read(file, key));
                } catch (AEADBadTagException | JSONException error) {
                    file.delete();
                }
            }
            entries.sort((a, b) -> Long.compare(a.optLong("at"), b.optLong("at")));
            return entries;
        }
    }

    void remove(List<String> ids) {
        synchronized (ShareQueue.class) {
            for (String id : ids) {
                if (ID.matcher(id).matches()) new File(directory, id).delete();
            }
        }
    }

    void clear() throws GeneralSecurityException, IOException {
        synchronized (ShareQueue.class) {
            File[] files = directory.listFiles();
            if (files != null) for (File file : files) file.delete();
            KeyStore store = KeyStore.getInstance("AndroidKeyStore");
            store.load(null);
            store.deleteEntry(KEY_ALIAS);
        }
    }

    private List<File> files() {
        List<File> entries = new ArrayList<>();
        File[] files = directory.listFiles();
        if (files == null) return entries;
        for (File file : files) if (ID.matcher(file.getName()).matches()) entries.add(file);
        return entries;
    }

    private static JSONObject read(File file, SecretKey key) throws GeneralSecurityException, IOException, JSONException {
        byte[] bytes = new byte[(int) file.length()];
        try (DataInputStream input = new DataInputStream(new FileInputStream(file))) {
            input.readFully(bytes);
        }
        if (bytes.length <= IV_LENGTH) throw new AEADBadTagException();
        Cipher cipher = Cipher.getInstance(TRANSFORMATION);
        cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, bytes, 0, IV_LENGTH));
        cipher.updateAAD(file.getName().getBytes(StandardCharsets.UTF_8));
        byte[] plain = cipher.doFinal(bytes, IV_LENGTH, bytes.length - IV_LENGTH);
        return new JSONObject(new String(plain, StandardCharsets.UTF_8));
    }

    private static SecretKey key() throws GeneralSecurityException, IOException {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        SecretKey existing = (SecretKey) store.getKey(KEY_ALIAS, null);
        if (existing != null) return existing;
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(
            new KeyGenParameterSpec.Builder(KEY_ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setKeySize(256)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .build()
        );
        return generator.generateKey();
    }
}
