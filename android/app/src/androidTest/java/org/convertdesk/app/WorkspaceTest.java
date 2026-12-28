package org.convertdesk.app;

import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.Assert.assertEquals;

@RunWith(AndroidJUnit4.class)
public class WorkspaceTest {
    @Test
    public void workspaceLoadsAndCalculates() throws Exception {
        String script = "(function() {" +
            "if(document.querySelectorAll('[data-section]').length !== 5) return false;" +
            "const input = document.querySelector('#expression');" +
            "if(!input) return false;" +
            "input.value = '2+3*4'; input.dispatchEvent(new Event('input'));" +
            "if(!document.querySelector('#calc-result').textContent.includes('14')) return false;" +
            "const theme = document.querySelector('#theme');" +
            "for(const choice of ['light','dark']) { theme.value = choice; theme.dispatchEvent(new Event('change'));" +
            "if(document.documentElement.dataset.theme !== choice) return false; }" +
            "Array.from(document.querySelectorAll('[data-section]')).find(b => b.dataset.section === 'File Converter').click();" +
            "return document.querySelectorAll('[data-tool]').length === 64;" +
            "})()";
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            AtomicReference<String> result = new AtomicReference<>("false");
            for (int i = 0; i < 60; i++) {
                CountDownLatch done = new CountDownLatch(1);
                scenario.onActivity(activity -> activity.getBridge().getWebView().evaluateJavascript(script, value -> {
                    result.set(value);
                    done.countDown();
                }));
                done.await(5, TimeUnit.SECONDS);
                if ("true".equals(result.get())) break;
                Thread.sleep(500);
            }
            assertEquals("true", result.get());
        }
    }
}
