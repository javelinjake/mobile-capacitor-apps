package uk.co.lewisdigital.littlefixing.dev;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void load() {
        super.load();
        // Holding an arrow down is walking, not a long press. The game's own ticks do not go through the view, so they stay.
        getBridge().getWebView().setHapticFeedbackEnabled(false);
    }
}
