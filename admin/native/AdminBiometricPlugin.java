package com.compsaan.fxmtadmin;

import android.os.Build;

import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.concurrent.Executor;

/**
 * Fingerprint / device-credential lock for «الإدارة» (v1.3.0).
 *
 * This plugin only answers "did the person holding the phone pass the
 * system biometric or device-credential prompt?". It never sees, stores
 * or sends the admin secret: the JavaScript layer keeps the existing
 * admin-secret fallback for devices without a usable biometric, a
 * cancelled prompt, or a failed check, so the owner is never locked out.
 *
 * On Android 11+ (API 30+) the prompt allows BIOMETRIC_WEAK or the
 * device credential (PIN/pattern/password) in one system prompt. On
 * older versions device-credential fallback inside BiometricPrompt is
 * not available, so a negative button is shown and the JS layer offers
 * the admin secret instead.
 */
@CapacitorPlugin(name = "AdminBiometric")
public class AdminBiometricPlugin extends Plugin {

    private int allowedAuthenticators() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            return BiometricManager.Authenticators.BIOMETRIC_WEAK
                    | BiometricManager.Authenticators.DEVICE_CREDENTIAL;
        }
        return BiometricManager.Authenticators.BIOMETRIC_WEAK;
    }

    @PluginMethod
    public void checkAvailability(PluginCall call) {
        JSObject out = new JSObject();
        try {
            int result = BiometricManager.from(getContext())
                    .canAuthenticate(allowedAuthenticators());
            out.put("available", result == BiometricManager.BIOMETRIC_SUCCESS);
            out.put("status", result);
            out.put("deviceCredentialAllowed",
                    Build.VERSION.SDK_INT >= Build.VERSION_CODES.R);
        } catch (Exception e) {
            out.put("available", false);
            out.put("status", -1);
            out.put("deviceCredentialAllowed", false);
        }
        call.resolve(out);
    }

    @PluginMethod
    public void authenticate(final PluginCall call) {
        final String title = sanitize(call.getString("title", "فتح الإدارة"), 60);
        final String subtitle = sanitize(
                call.getString("subtitle", "بصمتك أو قفل جهازك"), 120);
        final boolean allowDeviceCredential =
                Boolean.TRUE.equals(call.getBoolean("allowDeviceCredential", true));

        getActivity().runOnUiThread(() -> {
            try {
                if (!(getActivity() instanceof FragmentActivity)) {
                    call.reject("biometric_activity_unavailable", "no_fragment_activity");
                    return;
                }
                FragmentActivity activity = (FragmentActivity) getActivity();
                Executor executor = ContextCompat.getMainExecutor(activity);

                BiometricPrompt prompt = new BiometricPrompt(
                        activity, executor,
                        new BiometricPrompt.AuthenticationCallback() {
                            @Override
                            public void onAuthenticationSucceeded(
                                    BiometricPrompt.AuthenticationResult result) {
                                JSObject out = new JSObject();
                                out.put("authenticated", true);
                                out.put("method",
                                        result.getAuthenticationType()
                                                == BiometricPrompt.AUTHENTICATION_RESULT_TYPE_DEVICE_CREDENTIAL
                                                ? "device_credential" : "biometric");
                                call.resolve(out);
                            }

                            @Override
                            public void onAuthenticationError(
                                    int errorCode, CharSequence errString) {
                                // Includes user cancellation and lockout.
                                // JS then offers the admin-secret fallback.
                                call.reject(
                                        errString == null
                                                ? "biometric_error"
                                                : errString.toString(),
                                        String.valueOf(errorCode));
                            }

                            @Override
                            public void onAuthenticationFailed() {
                                // A single non-matching finger: the system
                                // prompt stays open; do not resolve/reject.
                            }
                        });

                BiometricPrompt.PromptInfo.Builder builder =
                        new BiometricPrompt.PromptInfo.Builder()
                                .setTitle(title)
                                .setSubtitle(subtitle)
                                .setConfirmationRequired(false);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                        && allowDeviceCredential) {
                    builder.setAllowedAuthenticators(
                            BiometricManager.Authenticators.BIOMETRIC_WEAK
                                    | BiometricManager.Authenticators.DEVICE_CREDENTIAL);
                } else {
                    builder.setAllowedAuthenticators(
                            BiometricManager.Authenticators.BIOMETRIC_WEAK);
                    builder.setNegativeButtonText("إلغاء");
                }
                prompt.authenticate(builder.build());
            } catch (Exception e) {
                call.reject("biometric_unavailable", e);
            }
        });
    }

    private String sanitize(String value, int maxLength) {
        String text = value == null ? "" : value.trim();
        if (text.isEmpty()) text = "الإدارة";
        return text.length() > maxLength ? text.substring(0, maxLength) : text;
    }
}
