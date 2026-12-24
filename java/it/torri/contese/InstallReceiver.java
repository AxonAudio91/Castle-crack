package it.torri.contese;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;

/** Riceve l'esito dell'installazione dell'aggiornamento. */
public class InstallReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        MainActivity app = MainActivity.current;
        int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = (Intent) intent.getParcelableExtra(Intent.EXTRA_INTENT);
            if (app != null && confirm != null) app.startActivity(confirm);
        } else if (status != PackageInstaller.STATUS_SUCCESS && app != null) {
            app.status("Non installato: riprova");
        }
    }
}
