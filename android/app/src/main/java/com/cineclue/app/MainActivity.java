package com.cineclue.app;

import android.app.AlertDialog;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(OttLauncherPlugin.class);
        super.onCreate(savedInstanceState);
    }


    @Override
    public void onBackPressed() {
        showExitDialog();
    }

    private void showExitDialog() {
        new AlertDialog.Builder(this)
            .setTitle("CineClue")
            .setMessage("게임을 종료할까요?")
            .setNegativeButton("취소", null)
            .setPositiveButton("종료", (dialog, which) -> finish())
            .show();
    }
}