import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, FlatList, TouchableOpacity, ScrollView,
    TextInput, Modal, KeyboardAvoidingView, Platform,
    Alert, ActivityIndicator, RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

import { useTheme, getGlobalStyles } from '../theme';
import {
    apiGetPlants, apiWaterPlant,
    apiGetPlant, apiCreateNote, apiGetNotes, apiDeleteNote,
    apiCreatePlant, apiDeletePlant,
    apiGetMe, apiUpdateMe
} from '../api';

import { WaterSuccessModal } from '../components/WaterSuccessModal';
import {
    rescheduleAllNotifications,
    schedulePlantNotification,
    cancelPlantNotifications,
} from '../notifications';

const calcDaysLeft = (lastWatered, interval) => {
    const now = new Date();
    const last = new Date(lastWatered);
    const diffDays = Math.floor((now - last) / (1000 * 60 * 60 * 24));
    return Math.max(0, interval - diffDays);
};

const ConfirmModal = ({ visible, title, subtitle, onCancel, onConfirm, theme }) => (
    <Modal visible={visible} animationType="fade" transparent={true}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' }}>
            <View style={{ width: '85%', backgroundColor: theme.card, borderRadius: 20, padding: 20, alignItems: 'center', elevation: 10 }}>
                <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: theme.danger + '20', justifyContent: 'center', alignItems: 'center', marginBottom: 15 }}>
                    <Ionicons name="trash" size={30} color={theme.danger} />
                </View>
                <Text style={{ fontSize: 20, fontWeight: 'bold', color: theme.text, marginBottom: 5 }}>{title}</Text>
                <Text style={{ fontSize: 14, color: theme.subText, marginBottom: 20, textAlign: 'center', lineHeight: 20 }}>{subtitle}</Text>
                <View style={{ flexDirection: 'row', width: '100%', gap: 10 }}>
                    <TouchableOpacity style={{ flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', backgroundColor: theme.bg }} onPress={onCancel}>
                        <Text style={{ color: theme.text, fontWeight: 'bold', fontSize: 16 }}>Отмена</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={{ flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', backgroundColor: theme.danger }} onPress={onConfirm}>
                        <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>Удалить</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    </Modal>
);


export const HomeScreen = ({ navigation }) => {
    const { theme } = useTheme();
    const styles = getGlobalStyles(theme);
    const [plants, setPlants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [wateredPlant, setWateredPlant] = useState(null);
    const [showWaterModal, setShowWaterModal] = useState(false);

    const [selectedTimer, setSelectedTimer] = useState(null);
    const [isTimerActionVisible, setTimerActionVisible] = useState(false);
    const [isDeleteConfirmVisible, setDeleteConfirmVisible] = useState(false); // Для модалки удаления

    const loadPlants = async () => {
        try {
            const data = await apiGetPlants();
            setPlants(data);
            rescheduleAllNotifications(data);
        } catch (e) {
            Alert.alert('Ошибка', e.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(useCallback(() => { loadPlants(); }, []));

    const handleWater = async (plant) => {
        try {
            await apiWaterPlant(plant.id);
            setPlants((prev) => prev.map((p) => p.id === plant.id ? { ...p, last_watered: new Date().toISOString() } : p));
            await schedulePlantNotification({ ...plant, last_watered: new Date().toISOString() });
            setWateredPlant({ name: plant.name, icon: plant.icon });
            setShowWaterModal(true);
        } catch (e) {
            Alert.alert('Ошибка', e.message);
        }
    };

    const confirmDeletePlant = async () => {
        if (!selectedTimer) return;
        try {
            await cancelPlantNotifications(selectedTimer.id);
            await apiDeletePlant(selectedTimer.id);
            setPlants(plants.filter(p => p.id !== selectedTimer.id));
            setDeleteConfirmVisible(false);
        } catch (e) {
            Alert.alert('Ошибка', e.message);
        }
    };

    const handleLongPress = (plant) => {
        setSelectedTimer(plant);
        setTimerActionVisible(true);
    };

    const renderPlantCard = ({ item }) => {
        if (item.isAddCard) {
            return (
                <TouchableOpacity style={[styles.card, styles.addCard]} onPress={() => navigation.navigate('AddPlant')}>
                    <View style={[styles.cardImagePlaceholder, { backgroundColor: 'transparent' }]}>
                        <Ionicons name="add" size={40} color={theme.subText} />
                    </View>
                    <Text style={[styles.cardTitle, { color: theme.subText }]}>Добавить</Text>
                </TouchableOpacity>
            );
        }
        const daysLeft = calcDaysLeft(item.last_watered, item.watering_interval);
        const isUrgent = daysLeft === 0;

        return (
            <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('PlantDetail', { plantId: item.id })}>
                <View style={styles.cardImagePlaceholder}><Text style={styles.cardIcon}>{item.icon}</Text></View>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <View style={[styles.statusBadge, isUrgent && styles.statusBadgeUrgent]}>
                    <Text style={[styles.statusText, isUrgent && styles.statusTextUrgent]}>
                        {isUrgent ? 'Полить сегодня!' : `Через ${daysLeft} дн.`}
                    </Text>
                </View>
            </TouchableOpacity>
        );
    };

    if (loading) {
        return (
            <View style={[styles.mainContainer, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={theme.primary} />
            </View>
        );
    }

    const sorted = [...plants].sort((a, b) => calcDaysLeft(a.last_watered, a.watering_interval) - calcDaysLeft(b.last_watered, b.watering_interval));

    return (
        <View style={{ flex: 1 }}>
            <WaterSuccessModal visible={showWaterModal} plantName={wateredPlant?.name} plantIcon={wateredPlant?.icon} onClose={() => setShowWaterModal(false)} />

            <ScrollView style={styles.mainContainer} contentContainerStyle={{ paddingBottom: 120 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadPlants(); }} />}>
                <Text style={styles.sectionHeader}>Мои растения</Text>
                <FlatList data={[...plants, { id: 'add_button', isAddCard: true }]} renderItem={renderPlantCard} keyExtractor={(i) => i.id} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carouselContainer} scrollEnabled />

                {plants.length > 0 && <Text style={[styles.sectionHeader, { marginTop: 10 }]}>Ближайший полив</Text>}
                {sorted.map((plant) => {
                    const daysLeft = calcDaysLeft(plant.last_watered, plant.watering_interval);
                    const isUrgent = daysLeft === 0;
                    return (
                        <TouchableOpacity key={plant.id} style={styles.timerRow} onPress={() => navigation.navigate('PlantDetail', { plantId: plant.id })} onLongPress={() => handleLongPress(plant)} delayLongPress={400}>
                            <Text style={styles.timerIcon}>{plant.icon}</Text>
                            <Text style={styles.timerName}>{plant.name}</Text>
                            <Text style={[styles.timerDays, isUrgent && { color: theme.danger }]}>{isUrgent ? 'Сегодня' : `${daysLeft} дн.`}</Text>
                        </TouchableOpacity>
                    );
                })}

                {plants.length === 0 && (
                    <Text style={{ textAlign: 'center', color: theme.subText, marginTop: 40, fontSize: 16 }}>Пока нет растений 🌱{'\n'}Добавь первое!</Text>
                )}
            </ScrollView>

            <Modal visible={isTimerActionVisible} animationType="fade" transparent={true}>
                <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setTimerActionVisible(false)}>
                    <View style={styles.actionModalBox}>
                        <Text style={{ fontSize: 50, marginBottom: 10 }}>{selectedTimer?.icon}</Text>
                        <Text style={styles.actionModalTitle}>{selectedTimer?.name}</Text>
                        <Text style={styles.actionModalSubtitle}>Что сделать с растением?</Text>
                        
                        <View style={styles.actionBtnRow}>
                            <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWater]} onPress={() => { setTimerActionVisible(false); if(selectedTimer) handleWater(selectedTimer); }}>
                                <Text style={styles.actionBtnTextWhite}>Полить</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.actionBtn, styles.actionBtnDelete]} onPress={() => { setTimerActionVisible(false); setTimeout(() => setDeleteConfirmVisible(true), 300); }}>
                                <Text style={styles.actionBtnTextDanger}>Удалить</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableOpacity>
            </Modal>

            <ConfirmModal 
                theme={theme}
                visible={isDeleteConfirmVisible}
                title="Удалить растение?"
                subtitle={`Вы действительно хотите навсегда удалить "${selectedTimer?.name}"?`}
                onCancel={() => setDeleteConfirmVisible(false)}
                onConfirm={confirmDeletePlant}
            />
        </View>
    );
};

export const AddPlantScreen = ({ navigation }) => {
    const { theme } = useTheme();
    const styles = getGlobalStyles(theme);
    const [name, setName] = useState('');
    const [interval, setInterval] = useState(3);
    const [selectedIcon, setSelectedIcon] = useState('🌿');
    const [saving, setSaving] = useState(false);
    const ICONS = ['🌿', '🌵', '🍃', '🪴', '🌸', '🌲', '🌴'];

    const handleSave = async () => {
        if (!name.trim()) return;
        setSaving(true);
        try {
            await apiCreatePlant(name.trim(), selectedIcon, interval);
            navigation.goBack();
        } catch (e) {
            Alert.alert('Ошибка', e.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <View style={[styles.mainContainer, { padding: 20 }]}>
            <Text style={styles.inputLabel}>Как назовём?</Text>
            <TextInput style={styles.inputField} placeholderTextColor={theme.subText} placeholder="Например: Фикус Вася" value={name} onChangeText={setName} />
            <Text style={styles.inputLabel}>Выберите иконку:</Text>
            <View style={styles.iconPickerRow}>
                {ICONS.map((icon, i) => (
                    <TouchableOpacity key={i} style={[styles.iconBox, selectedIcon === icon && styles.iconBoxActive]} onPress={() => setSelectedIcon(icon)}>
                        <Text style={styles.iconBoxText}>{icon}</Text>
                    </TouchableOpacity>
                ))}
            </View>
            <Text style={styles.inputLabel}>Поливать каждые (дней):</Text>
            <View style={styles.counterRow}>
                <TouchableOpacity style={styles.counterBtn} onPress={() => setInterval(Math.max(1, interval - 1))}><Ionicons name="remove" size={24} color={theme.text} /></TouchableOpacity>
                <Text style={styles.counterText}>{interval}</Text>
                <TouchableOpacity style={styles.counterBtn} onPress={() => setInterval(interval + 1)}><Ionicons name="add" size={24} color={theme.text} /></TouchableOpacity>
            </View>
            <TouchableOpacity style={[styles.saveBtn, (!name.trim() || saving) && { backgroundColor: theme.border }]} disabled={!name.trim() || saving} onPress={handleSave}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Сохранить растение</Text>}
            </TouchableOpacity>
        </View>
    );
};

export const SettingsScreen = ({ navigation }) => {
    const { theme, themeName, setThemeName } = useTheme();
    const styles = getGlobalStyles(theme);
    const [isThemeModalVisible, setThemeModalVisible] = useState(false);
    const [isAboutModalVisible, setAboutModalVisible] = useState(false);
    const [email, setEmail] = useState('');
    const themeLabels = { light: 'Светлая', dark: 'Тёмная', green: 'Зеленая' };

    useEffect(() => { apiGetMe().then((data) => setEmail(data.email)).catch(() => {}); }, []);

    const handleThemeChange = async (key) => {
        setThemeName(key);
        setThemeModalVisible(false);
        try { await apiUpdateMe({ theme: key }); } catch (e) { console.log('Не удалось сохранить тему на сервере:', e.message); }
    };

    const handleLogout = async () => {
        await AsyncStorage.removeItem('userToken');
        navigation.replace('Register');
    };

    return (
        <View style={[styles.mainContainer, { paddingHorizontal: 20, paddingTop: 40 }]}>
            <View style={styles.settingsAvatarContainer}><View style={styles.avatarCircle}><Ionicons name="person" size={50} color={theme.bg} /></View></View>
            <View style={styles.emailPill}><Text style={styles.emailPillText}>{email || '...'}</Text></View>

            <View style={styles.settingsGroup}>
                <TouchableOpacity style={styles.settingsRow} onPress={() => setThemeModalVisible(true)}>
                    <View style={styles.settingsRowLeft}>
                        <View style={styles.settingsIconBg}><Ionicons name="color-palette" size={20} color={theme.text} /></View>
                        <Text style={styles.settingsRowText}>Тема оформления</Text>
                    </View>
                    <View style={styles.settingsRowRight}>
                        <Text style={styles.settingsRowValue}>{themeLabels[themeName]}</Text>
                        <Ionicons name="chevron-forward" size={20} color={theme.border} />
                    </View>
                </TouchableOpacity>
                <View style={styles.settingsDivider} />
                <TouchableOpacity style={styles.settingsRow} onPress={() => setAboutModalVisible(true)}>
                    <View style={styles.settingsRowLeft}>
                        <View style={styles.settingsIconBg}><Ionicons name="information" size={24} color={theme.text} /></View>
                        <Text style={styles.settingsRowText}>О проекте</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={theme.border} />
                </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.logoutBtnNew} onPress={handleLogout}>
                <Text style={styles.logoutBtnTextNew}>Выйти из аккаунта</Text>
            </TouchableOpacity>

            <Modal visible={isThemeModalVisible} animationType="fade" transparent={true}>
                <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setThemeModalVisible(false)}>
                    <View style={styles.themeModalBox}>
                        <Text style={styles.modalTitle}>Выберите тему</Text>
                        {Object.keys(themeLabels).map((key) => (
                            <TouchableOpacity key={key} style={styles.themeOption} onPress={() => handleThemeChange(key)}>
                                <Text style={[styles.themeOptionText, themeName === key && { color: theme.primary, fontWeight: 'bold' }]}>{themeLabels[key]}</Text>
                                {themeName === key && <Ionicons name="checkmark" size={24} color={theme.primary} />}
                            </TouchableOpacity>
                        ))}
                    </View>
                </TouchableOpacity>
            </Modal>

            <Modal visible={isAboutModalVisible} animationType="fade" transparent={true}>
                <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setAboutModalVisible(false)}>
                    <View style={styles.actionModalBox}>
                        <View style={styles.aboutModalLogo}><Ionicons name="leaf" size={40} color={theme.primary} /></View>
                        <Text style={styles.actionModalTitle}>Умный Сад</Text>
                        <Text style={[styles.actionModalSubtitle, { textAlign: 'center', lineHeight: 22 }]}>Дипломный проект{'\n'}Версия: 1.0.0{'\n\n'}Разработано с любовью к растениям 🪴</Text>
                        <TouchableOpacity style={[styles.actionBtn, styles.actionBtnWater, { width: '100%' }]} onPress={() => setAboutModalVisible(false)}>
                            <Text style={styles.actionBtnTextWhite}>Закрыть</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
    );
};

export const PlantDetailScreen = ({ route, navigation }) => {
    const { plantId } = route.params;
    const { theme } = useTheme();
    const styles = getGlobalStyles(theme);

    const [plant, setPlant] = useState(null);
    const [notes, setNotes] = useState([]);
    const [expandedNoteId, setExpandedNoteId] = useState(null);
    const [isModalVisible, setModalVisible] = useState(false);
    const [newNoteText, setNewNoteText] = useState('');
    const [loading, setLoading] = useState(true);
    const [showWaterModal, setShowWaterModal] = useState(false); 
    const [deletePlantConfirmVisible, setDeletePlantConfirmVisible] = useState(false);
    const [noteToDelete, setNoteToDelete] = useState(null);

    const loadData = async () => {
        try {
            const [plantData, notesData] = await Promise.all([apiGetPlant(plantId), apiGetNotes(plantId)]);
            setPlant(plantData); setNotes(notesData);
        } catch (e) { Alert.alert('Ошибка', e.message); } finally { setLoading(false); }
    };

    useEffect(() => { loadData(); }, []);

    const handleWater = async () => {
        try {
            const updated = await apiWaterPlant(plantId);
            setPlant(updated);
            await schedulePlantNotification(updated);
            setShowWaterModal(true); 
        } catch (e) { Alert.alert('Ошибка', e.message); }
    };

    const handleAddNote = async () => {
        if (!newNoteText.trim()) return;
        try {
            const note = await apiCreateNote(plantId, newNoteText.trim());
            setNotes([note, ...notes]);
            setNewNoteText('');
            setModalVisible(false);
        } catch (e) { Alert.alert('Ошибка', e.message); }
    };

    const confirmDeleteNote = async () => {
        if (!noteToDelete) return;
        try {
            await apiDeleteNote(noteToDelete);
            setNotes(notes.filter((n) => n.id !== noteToDelete));
            setNoteToDelete(null);
        } catch (e) { Alert.alert('Ошибка', e.message); }
    };

    const confirmDeletePlant = async () => {
        try {
            await cancelPlantNotifications(plantId);
            await apiDeletePlant(plantId);
            setDeletePlantConfirmVisible(false);
            navigation.goBack();
        } catch (e) { Alert.alert('Ошибка', e.message); }
    };

    if (loading || !plant) {
        return (
            <View style={[styles.mainContainer, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={theme.primary} />
            </View>
        );
    }

    const daysLeft = calcDaysLeft(plant.last_watered, plant.watering_interval);

    return (
        <View style={styles.mainContainer}>
            <WaterSuccessModal visible={showWaterModal} plantName={plant?.name} plantIcon={plant?.icon} onClose={() => setShowWaterModal(false)} />

            <ConfirmModal 
                theme={theme}
                visible={deletePlantConfirmVisible}
                title="Удалить растение?"
                subtitle={`Вы действительно хотите навсегда удалить "${plant.name}"?`}
                onCancel={() => setDeletePlantConfirmVisible(false)}
                onConfirm={confirmDeletePlant}
            />

            <ConfirmModal 
                theme={theme}
                visible={!!noteToDelete}
                title="Удалить запись?"
                subtitle="Эта запись из дневника будет безвозвратно удалена."
                onCancel={() => setNoteToDelete(null)}
                onConfirm={confirmDeleteNote}
            />

            <ScrollView contentContainerStyle={{ paddingBottom: 50 }}>
                <View style={styles.detailHeader}>
                    <View style={styles.detailBigIconWrap}>
                        <Text style={{ fontSize: 80 }}>{plant.icon}</Text>
                    </View>
                    <Text style={styles.detailTitle}>{plant.name}</Text>
                    <Text style={[styles.detailSubtitle, daysLeft > 0 && { color: theme.subText }]}>
                        {daysLeft === 0 ? 'Нужно полить сегодня! 💧' : `Следующий полив через ${daysLeft} дн.`}
                    </Text>
                </View>

                <TouchableOpacity style={styles.waterGiantBtn} onPress={handleWater}>
                    <Ionicons name="water" size={32} color="#fff" />
                    <Text style={styles.waterGiantBtnText}>Я полил его!</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setDeletePlantConfirmVisible(true)} style={{ marginHorizontal: 20, marginTop: 10, padding: 14, borderRadius: 15, borderWidth: 1, borderColor: theme.danger, alignItems: 'center' }}>
                    <Text style={{ color: theme.danger, fontWeight: 'bold' }}>Удалить растение</Text>
                </TouchableOpacity>

                <View style={styles.notesSection}>
                    <Text style={styles.sectionHeader}>Дневник растения</Text>
                    {notes.map((note) => (
                        <View key={note.id} style={styles.noteCard}>
                            <TouchableOpacity style={styles.noteHeader} onPress={() => setExpandedNoteId(expandedNoteId === note.id ? null : note.id)} onLongPress={() => setNoteToDelete(note.id)}>
                                <Text style={styles.noteDate}>{new Date(note.created_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</Text>
                                <Ionicons name={expandedNoteId === note.id ? 'chevron-up' : 'chevron-down'} size={24} color={theme.subText} />
                            </TouchableOpacity>
                            {expandedNoteId === note.id && <View style={styles.noteContent}><Text style={styles.noteText}>{note.content}</Text></View>}
                        </View>
                    ))}
                    <TouchableOpacity style={styles.addNoteBtn} onPress={() => setModalVisible(true)}>
                        <Ionicons name="add-circle-outline" size={22} color={theme.primary} style={{ marginRight: 8 }} />
                        <Text style={styles.addNoteBtnText}>Добавить запись</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>

            <Modal visible={isModalVisible} animationType="fade" transparent>
                <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
                    <View style={styles.modalBox}>
                        <Text style={styles.modalTitle}>Новая запись</Text>
                        <TextInput style={styles.modalInput} placeholderTextColor={theme.subText} placeholder="Что нового у растения?" multiline value={newNoteText} onChangeText={setNewNoteText} autoFocus />
                        <View style={styles.modalButtons}>
                            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setModalVisible(false)}><Text style={styles.modalCancelBtnText}>Отмена</Text></TouchableOpacity>
                            <TouchableOpacity style={styles.modalSaveBtn} onPress={handleAddNote}><Text style={styles.modalSaveBtnText}>Сохранить</Text></TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
};