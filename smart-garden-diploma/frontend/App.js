import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, TextInput, TouchableOpacity,
    Modal, KeyboardAvoidingView, Platform, StyleSheet, ActivityIndicator,
    LogBox
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ThemeProvider, useTheme } from './src/theme';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { HomeScreen, PlantDetailScreen, SettingsScreen, AddPlantScreen } from './src/screens/Stubs';
import { apiGetMe, apiUpdateMe } from './src/api';

LogBox.ignoreAllLogs(true);

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const EditableHeaderTitle = () => {
    const { theme } = useTheme();
    const [isModalVisible, setModalVisible] = useState(false);
    const [gardenName, setGardenName] = useState('Мой Сад 🪴');
    const [tempName, setTempName] = useState('');

    useEffect(() => {
        apiGetMe()
            .then((data) => { if (data.garden_name) setGardenName(data.garden_name); })
            .catch(() => {});
    }, []);

    const openModal = () => { setTempName(gardenName); setModalVisible(true); };

    const saveName = async () => {
        const name = tempName.trim() || gardenName;
        setGardenName(name);
        setModalVisible(false);
        try { await apiUpdateMe({ garden_name: name }); } catch (e) { console.log(e.message); }
    };

    return (
        <View>
            <TouchableOpacity onPress={openModal} activeOpacity={0.7}>
                <Text style={{ fontSize: 24, fontWeight: 'bold', color: theme.text }}>
                    {gardenName}
                </Text>
            </TouchableOpacity>

            <Modal visible={isModalVisible} animationType="fade" transparent>
                <KeyboardAvoidingView
                    style={styles.modalOverlay}
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                >
                    <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
                        <Text style={[styles.modalTitle, { color: theme.text }]}>
                            Название сада
                        </Text>
                        <TextInput
                            style={[styles.modalInput, { backgroundColor: theme.bg, color: theme.text }]}
                            value={tempName}
                            onChangeText={setTempName}
                            autoFocus
                            maxLength={20}
                            placeholderTextColor={theme.subText}
                        />
                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={styles.modalCancelBtn}
                                onPress={() => setModalVisible(false)}
                            >
                                <Text style={[styles.modalCancelBtnText, { color: theme.subText }]}>
                                    Отмена
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalSaveBtn, { backgroundColor: theme.primary }]}
                                onPress={saveName}
                            >
                                <Text style={styles.modalSaveBtnText}>Сохранить</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
};

function AppNavigator() {
    const { theme } = useTheme();
    const [initialRoute, setInitialRoute] = useState(null);
    const navigationRef = useRef(null);

    useEffect(() => {
        AsyncStorage.getItem('userToken').then((token) => {
            setInitialRoute(token ? 'Main' : 'Register');
        });
    }, []);

    if (!initialRoute) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.bg }}>
                <ActivityIndicator size="large" color={theme.primary} />
            </View>
        );
    }

    return (
        <NavigationContainer ref={navigationRef}>
            <Stack.Navigator initialRouteName={initialRoute}>
                <Stack.Screen
                    name="Register"
                    component={RegisterScreen}
                    options={{ headerShown: false }}
                />

                <Stack.Screen name="Main" options={{ headerShown: false }}>
                    {() => (
                        <Tab.Navigator
                            screenOptions={({ route }) => ({
                                tabBarIcon: ({ focused, color }) => {
                                    const iconName = route.name === 'HomeTab'
                                        ? (focused ? 'leaf' : 'leaf-outline')
                                        : (focused ? 'settings' : 'settings-outline');
                                    return <Ionicons name={iconName} size={28} color={color} />;
                                },
                                tabBarShowLabel: false,
                                tabBarActiveTintColor: theme.primary,
                                tabBarInactiveTintColor: theme.subText,
                                safeAreaInsets: { bottom: 0 },
                                tabBarStyle: {
                                    position: 'absolute',
                                    bottom: 25, left: 20, right: 20,
                                    height: 50,
                                    paddingBottom: 0,
                                    paddingTop: 0,
                                    backgroundColor: theme.card,
                                    borderRadius: 50,
                                    borderTopWidth: 0,
                                    shadowColor: '#000',
                                    shadowOpacity: 0.1,
                                    shadowRadius: 10,
                                    shadowOffset: { width: 0, height: 5 },
                                    elevation: 5,
                                },
                                tabBarItemStyle: {
                                  flex: 1,
                                  height: 70,
                                  justifyContent: 'buttom',
                                  alignItems: 'buttom',
                                  paddingTop: 0,
                                  paddingBottom: 0,
                                  marginTop: 0,
                                  marginBottom: 0,
                              },
                              tabBarIconStyle: {
                                  marginTop: 0,
                                  marginBottom: 0,
                              },
                                contentStyle: { paddingBottom: 110 },
                              })}
                        >
                            <Tab.Screen
                                name="HomeTab"
                                component={HomeScreen}
                                options={{
                                    headerTitle: () => <EditableHeaderTitle />,
                                    headerStyle: {
                                        backgroundColor: theme.bg,
                                        shadowColor: 'transparent',
                                        elevation: 0,
                                    },
                                }}
                            />
                            <Tab.Screen
                                name="SettingsTab"
                                component={SettingsScreen}
                                options={{
                                    title: 'Настройки',
                                    headerStyle: {
                                        backgroundColor: theme.bg,
                                        shadowColor: 'transparent',
                                        elevation: 0,
                                    },
                                    headerTintColor: theme.text,
                                }}
                            />
                        </Tab.Navigator>
                    )}
                </Stack.Screen>

                <Stack.Screen
                    name="PlantDetail"
                    component={PlantDetailScreen}
                    options={{
                        title: 'О растении',
                        headerStyle: { backgroundColor: theme.bg },
                        headerTintColor: theme.text,
                    }}
                />
                <Stack.Screen
                    name="AddPlant"
                    component={AddPlantScreen}
                    options={{
                        title: 'Новый питомец',
                        headerStyle: { backgroundColor: theme.bg },
                        headerTintColor: theme.text,
                    }}
                />
            </Stack.Navigator>
        </NavigationContainer>
    );
}

export default function App() {
    return (
        <ThemeProvider>
            <AppNavigator />
        </ThemeProvider>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalBox: {
        width: '80%',
        borderRadius: 20,
        padding: 20,
        elevation: 10,
    },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15 },
    modalInput: { borderRadius: 12, padding: 15, fontSize: 16, marginBottom: 20 },
    modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
    modalCancelBtn: { paddingVertical: 10, paddingHorizontal: 15 },
    modalCancelBtnText: { fontSize: 16, fontWeight: 'bold' },
    modalSaveBtn: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 10 },
    modalSaveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});