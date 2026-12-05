import React, { useEffect, useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { useApi } from '../../Api/ApiContextProvider';
import { getMerchandiseInfo, MerchandiseInfo } from '../../Api/MerchandiseApi';
import { getUserInfo, UserInfo } from '../../Api/UserApi';
import { ItemList } from '../../Components/ItemList';
import LoadingScreen from '../../Components/LoadingScreen';
import MenuHeader from '../../Components/MenuHeader';
import { Permission } from '../../constants/api/Models/Permission';
import { useTheme } from '../../Themes/ThemeContextProvider';
import InsufficientPermissions from '../Auth/InsufficientPermissions';
import TapABuzzCard from './TapABuzzCard';

const requiredPermissions: Permission[] = [Permission.READ_MERCHANDISE, Permission.DISTRIBUTE_SWAG];

/*
Architecture:
Merchandise Screen > TapABuzzCard > BuzzCardPrompt
*/
function MerchandiseScreen() {
  const api = useApi();
  const [user, setUser] = useState<UserInfo | null | undefined>(undefined);
  const [missingPermissions, setMissingPermissions] = useState<Permission[] | undefined>(undefined);
  const { currentTheme } = useTheme();

  async function onRefreshUser(forceRefresh: boolean = false) {
    if (!user || forceRefresh) {
      setUser(await getUserInfo(api));
    }
  }

  function getPermissions() {
    let missing: Permission[] = [];
    if (user && user.allPermissions) {
      const permissions = user.allPermissions;
      missing = requiredPermissions.filter((item) => !permissions.includes(item));
    }
    setMissingPermissions(missing);
  }

  useEffect(() => {
    onRefreshUser(true);
  }, []);

  useEffect(() => {
    getPermissions();
  }, [user]);

  function MerchandiseSelectionScreen() {
    const [merchandises, setMerchandises] = useState<MerchandiseInfo[] | null | undefined>(
      undefined,
    );
    const [merchandise, setMerchandise] = useState<MerchandiseInfo | undefined>(undefined);
    const styles = createStyles(currentTheme);

    async function onRefreshMerchandise(forceRefresh: boolean = false) {
      if (forceRefresh) {
        setMerchandises(await getMerchandiseInfo(api));
      }
    }

    useEffect(() => {
      onRefreshMerchandise(true);
    }, []);

    return (
      <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.background }]}>
        <View style={styles.viewContainer}>
          {merchandise ? (
            <TapABuzzCard merchandise={merchandise} setMerchandise={setMerchandise}></TapABuzzCard>
          ) : merchandises ? (
            <ItemList
              items={merchandises}
              onItemSelected={(item) => {
                setMerchandise(item);
              }}
              title={<MenuHeader title={'What do you want to take attendance for?'}></MenuHeader>}
              itemKey={(item) => item.id.toString()}
              empty={<Text style={styles.items}>No items available</Text>}
              itemContent={(item) => <Text style={styles.items}>{item.name}</Text>}
            />
          ) : (
            <LoadingScreen></LoadingScreen>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <>
      {user && missingPermissions ? (
        missingPermissions.length != 0 ? (
          <InsufficientPermissions
            featureName="Merchandise"
            requiredPermissions={requiredPermissions}
            missingPermissions={missingPermissions}
            onRetry={() => {
              onRefreshUser(true);
            }}
          ></InsufficientPermissions>
        ) : (
          <MerchandiseSelectionScreen></MerchandiseSelectionScreen>
        )
      ) : (
        <LoadingScreen></LoadingScreen>
      )}
    </>
  );
}

function createStyles(currentTheme: ReturnType<typeof useTheme>['currentTheme']) {
  return StyleSheet.create({
    container: { flex: 1 },
    viewContainer: { flex: 1, padding: 10 },
    items: {
      color: currentTheme.onSurface,
      fontSize: 18,
      marginHorizontal: 17,
    },
    title: {
      color: currentTheme.onSurface,
      fontSize: 25,
      marginHorizontal: 17,
      marginTop: 10,
      marginBottom: 10,
    },
  });
}

export default MerchandiseScreen;
