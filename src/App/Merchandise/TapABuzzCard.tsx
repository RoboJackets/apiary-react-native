import React, { useState } from 'react';
import { Modal, Platform, StyleSheet, View } from 'react-native';
import { useApi } from '../../Api/ApiContextProvider';
import {
  distributeMerchandise,
  DistributionStatusResponse,
  getDistributionStatus,
  MerchandiseInfo,
} from '../../Api/MerchandiseApi';
import BuzzCardPrompt, { BuzzCardTap } from '../../Components/BuzzCardPrompt';
import MenuHeader from '../../Components/MenuHeader';
import RoundedButton from '../../Components/RoundedButton';
import Snackbar, { SnackbarMessage } from '../../Components/Snackbar';
import ThemedText from '../../Components/ThemedText';
import { useTheme } from '../../Themes/ThemeContextProvider';

type MerchandiseProps = {
  merchandise: MerchandiseInfo;
  setMerchandise: (state: MerchandiseInfo | undefined) => void;
};

export type LastScannedProps = {
  name: string;
  id: number;
};

type PickupDialog =
  | { type: 'loading' }
  | { type: 'confirm'; status: DistributionStatusResponse; tap: BuzzCardTap }
  | { type: 'already'; status: DistributionStatusResponse }
  | { type: 'error'; title: string; message: string }
  | { type: 'saving'; status: DistributionStatusResponse; tap: BuzzCardTap };

function TapABuzzCard({ merchandise, setMerchandise }: MerchandiseProps) {
  const api = useApi();
  const { currentTheme } = useTheme();
  const [totalDistributed, setTotalDistributed] = useState<number>(0);
  const [lastScanned, setLastScanned] = useState<LastScannedProps | null>(null);
  const [dialog, setDialog] = useState<PickupDialog | null>(null);
  const [snackbar, setSnackbar] = useState<SnackbarMessage | null>(null);

  const recordMerchandise = async (tap: BuzzCardTap) => {
    setSnackbar(null);
    setDialog({ type: 'loading' });

    const res = await getDistributionStatus(api, merchandise.id, tap.gtid);

    if (!res.success) {
      setDialog({
        type: 'error',
        title: 'Ineligible for item',
        message: res.error,
      });
      return;
    }

    if (res.data.can_distribute) {
      setDialog({ type: 'confirm', status: res.data, tap });
      return;
    }

    setDialog({ type: 'already', status: res.data });
  };

  const confirmPickup = async () => {
    if (dialog?.type !== 'confirm') {
      return;
    }

    const { status, tap } = dialog;
    setDialog({ type: 'saving', status, tap });

    const providedVia = `MyRoboJackets ${Platform.OS === 'ios' ? 'iOS' : 'Android'} - ${tap.source}`;
    const res = await distributeMerchandise(api, merchandise.id, tap.gtid, providedVia);

    if (!res.success) {
      setDialog({
        type: 'error',
        title: 'Distribution error',
        message: res.error,
      });
      return;
    }

    setLastScanned({
      id: tap.gtid,
      name: res.data.user.name,
    });
    setTotalDistributed((prev) => prev + 1);
    setDialog(null);
    setSnackbar({
      id: Date.now(),
      text: `Saved pickup for ${res.data.user.name}`,
    });
  };

  function TopPanel() {
    return (
      <View>
        <RoundedButton
          title="Change merchandise"
          onPress={() => {
            setMerchandise(undefined);
          }}
        />
        <MenuHeader title={`Distributing ${merchandise.name}`}></MenuHeader>
        <ThemedText
          style={styles.topPanelText}
          title={`Last scanned: ${lastScanned?.name || 'None'}`}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <TopPanel></TopPanel>
      <BuzzCardPrompt onBuzzCardTap={recordMerchandise} paused={dialog !== null}></BuzzCardPrompt>
      <View style={styles.bottomPanel}>
        <ThemedText
          style={styles.bottomPanelText}
          title={`Total distributed: ${totalDistributed}`}
        />
      </View>
      <Snackbar message={snackbar} />
      <PickupStatusDialog
        dialog={dialog}
        backgroundColor={currentTheme.background.toString()}
        onConfirm={confirmPickup}
        onDismiss={() => setDialog(null)}
      />
    </View>
  );
}

function PickupStatusDialog({
  dialog,
  backgroundColor,
  onConfirm,
  onDismiss,
}: {
  dialog: PickupDialog | null;
  backgroundColor: string;
  onConfirm: () => void;
  onDismiss: () => void;
}) {
  if (dialog === null) {
    return null;
  }

  let title = '';
  let body = '';
  let confirmLabel: string | null = null;

  if (dialog.type === 'loading' || dialog.type === 'saving') {
    title = dialog.type === 'loading' ? 'Checking pickup…' : 'Saving pickup…';
    body = '';
  } else if (dialog.type === 'confirm') {
    title = 'Confirm pickup?';
    const size = dialog.status.distribution.size?.display_name;
    body = size ? `${dialog.status.user.name}\nSize: ${size}` : dialog.status.user.name;
    confirmLabel = 'Mark picked up';
  } else if (dialog.type === 'already') {
    const providedBy = dialog.status.distribution.provided_by?.full_name ?? 'unknown user';
    const providedAt = dialog.status.distribution.provided_at
      ? new Date(dialog.status.distribution.provided_at).toLocaleDateString()
      : 'unknown date';
    title = 'Item already picked up';
    body = `${dialog.status.user.name}\nDistributed by ${providedBy} on ${providedAt}`;
  } else {
    title = dialog.title;
    body = dialog.message;
  }

  return (
    <Modal animationType="fade" transparent={true}>
      <View style={styles.modalBackdrop}>
        <View style={[styles.modalView, { backgroundColor }]}>
          <ThemedText style={styles.modalTitle} title={title} />
          {body !== '' ? <ThemedText style={styles.modalBody} title={body} /> : null}
          {dialog.type === 'loading' || dialog.type === 'saving' ? null : (
            <View style={styles.modalButtons}>
              {confirmLabel ? <RoundedButton title={confirmLabel} onPress={onConfirm} /> : null}
              <RoundedButton
                title={confirmLabel ? 'Cancel' : 'Close'}
                onPress={onDismiss}
                color="#666"
              />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  bottomPanel: {
    alignSelf: 'flex-end',
    marginTop: 'auto',
    paddingHorizontal: 10,
  },
  bottomPanelText: {
    fontSize: 20,
    textAlign: 'right',
  },
  modalBackdrop: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    flex: 1,
    justifyContent: 'center',
  },
  modalBody: {
    fontSize: 16,
    marginBottom: 20,
    textAlign: 'center',
  },
  modalButtons: {
    gap: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalView: {
    borderRadius: 20,
    padding: 20,
    width: '80%',
  },
  topPanelText: {
    fontSize: 20,
    paddingHorizontal: 10,
  },
});

export default TapABuzzCard;
