package com.cineclue.app;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

@CapacitorPlugin(name = "OttLauncher")
public class OttLauncherPlugin extends Plugin {

    private static final Set<String> ALLOWED_PACKAGES =
        new HashSet<>(Arrays.asList(
            "com.netflix.mediaclient",
            "com.disney.disneyplus",
            "net.cj.cjhv.gs.tving",
            "com.coupang.mobile.play",
            "kr.co.captv.pooqV2",
            "com.frograms.wplay"
        ));

    @PluginMethod
    public void openApp(PluginCall call) {
        String packageName = call.getString("packageName");

        if (packageName == null ||
            !ALLOWED_PACKAGES.contains(packageName)) {
            call.reject("Invalid OTT target");
            return;
        }

        getActivity().runOnUiThread(() -> {
            JSObject result = new JSObject();
            PackageManager pm = getContext().getPackageManager();

            try {
                pm.getPackageInfo(packageName, 0);
                result.put("installed", true);
            } catch (PackageManager.NameNotFoundException e) {
                result.put("installed", false);
                result.put("completed", false);
                call.resolve(result);
                return;
            }

            try {
                Intent intent = pm.getLaunchIntentForPackage(packageName);

                if (intent == null) {
                    result.put("completed", false);
                } else {
                    getActivity().startActivity(intent);
                    result.put("completed", true);
                }
            } catch (Exception e) {
                result.put("completed", false);
            }

            call.resolve(result);
        });
    }

    @PluginMethod
    public void openTitle(PluginCall call) {
        String url = call.getString("url");
        String packageName = call.getString("packageName");

        if (url == null || packageName == null ||
            !ALLOWED_PACKAGES.contains(packageName)) {
            call.reject("Invalid OTT target");
            return;
        }

        Uri uri = Uri.parse(url);
        String scheme = uri.getScheme();

        if (!"https".equals(scheme) &&
            !"coupangplay".equals(scheme)) {
            call.reject("Invalid OTT URL");
            return;
        }

        getActivity().runOnUiThread(() -> {
            JSObject result = new JSObject();

            try {
                getContext().getPackageManager()
                    .getPackageInfo(packageName, 0);
            } catch (PackageManager.NameNotFoundException e) {
                result.put("installed", false);
                result.put("completed", false);
                call.resolve(result);
                return;
            }

            result.put("installed", true);

            try {
                Intent intent = new Intent(
                    Intent.ACTION_VIEW, uri
                );

                intent.setPackage(packageName);
                getActivity().startActivity(intent);

                result.put("completed", true);
            } catch (Exception e) {
                result.put("completed", false);
            }

            call.resolve(result);
        });
    }
}
