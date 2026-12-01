package com.vault.personal;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AppInfo")
public class AppInfoPlugin extends Plugin {

    @PluginMethod
    public void getInfo(PluginCall call) {
        JSObject info = new JSObject();
        info.put("version", BuildConfig.VERSION_NAME);
        info.put("build", BuildConfig.VERSION_CODE);
        info.put("nativeApi", BuildConfig.NATIVE_API);
        info.put("builtAt", BuildConfig.BUILT_AT);
        call.resolve(info);
    }
}
