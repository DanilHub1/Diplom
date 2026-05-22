import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const themes = {
    light: {
        bg: '#F8FAF8', card: '#FFFFFF', text: '#1A1A1A', subText: '#888',
        primary: '#4CAF50', border: '#E0E0E0', danger: '#FF5252',
    },
    dark: {
        bg: '#121212', card: '#1E1E1E', text: '#FFFFFF', subText: '#888',
        primary: '#66BB6A', border: '#333', danger: '#FF5252',
    },
    green: {
        bg: '#E8F5E9', card: '#FFFFFF', text: '#1B5E20', subText: '#558B2F',
        primary: '#2E7D32', border: '#A5D6A7', danger: '#FF5252',
    },
};

export const getGlobalStyles = (theme) => ({
    mainContainer: { flex: 1, backgroundColor: theme.bg },
    sectionHeader: { fontSize: 20, fontWeight: 'bold', color: theme.text, paddingHorizontal: 20, paddingTop: 20, marginBottom: 10 },
    carouselContainer: { paddingHorizontal: 15, paddingVertical: 10, gap: 12 },
    card: { width: 130, backgroundColor: theme.card, borderRadius: 20, padding: 12, alignItems: 'center', elevation: 3, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8 },
    addCard: { borderWidth: 2, borderColor: theme.border, borderStyle: 'dashed', elevation: 0, shadowOpacity: 0 },
    cardImagePlaceholder: { width: 80, height: 80, borderRadius: 40, backgroundColor: theme.bg, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
    cardIcon: { fontSize: 40 },
    cardTitle: { fontSize: 13, fontWeight: '600', color: theme.text, textAlign: 'center', marginBottom: 6 },
    statusBadge: { backgroundColor: theme.bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
    statusBadgeUrgent: { backgroundColor: '#FFF3F3' },
    statusText: { fontSize: 11, color: theme.subText },
    statusTextUrgent: { color: theme.danger, fontWeight: 'bold' },
    timerRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.card, marginHorizontal: 20, marginBottom: 8, padding: 15, borderRadius: 15, elevation: 2 },
    timerIcon: { fontSize: 28, marginRight: 12 },
    timerName: { flex: 1, fontSize: 16, color: theme.text, fontWeight: '500' },
    timerDays: { fontSize: 14, color: theme.subText, fontWeight: '600' },
    inputLabel: { fontSize: 14, color: theme.subText, marginBottom: 6, marginTop: 14 },
    inputField: { backgroundColor: theme.card, borderRadius: 12, padding: 15, fontSize: 16, color: theme.text, borderWidth: 1, borderColor: theme.border },
    iconPickerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
    iconBox: { width: 48, height: 48, borderRadius: 12, backgroundColor: theme.card, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'transparent' },
    iconBoxActive: { borderColor: theme.primary, backgroundColor: theme.bg },
    iconBoxText: { fontSize: 24 },
    counterRow: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 4 },
    counterBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.card, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: theme.border },
    counterText: { fontSize: 24, fontWeight: 'bold', color: theme.text, minWidth: 40, textAlign: 'center' },
    saveBtn: { backgroundColor: theme.primary, padding: 18, borderRadius: 15, alignItems: 'center', marginTop: 30 },
    saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
    settingsAvatarContainer: { alignItems: 'center', marginBottom: 10, marginTop: 10 },
    avatarCircle: { width: 90, height: 90, borderRadius: 45, backgroundColor: theme.primary, justifyContent: 'center', alignItems: 'center' },
    emailPill: { alignSelf: 'center', backgroundColor: theme.card, paddingHorizontal: 20, paddingVertical: 8, borderRadius: 20, marginBottom: 30, elevation: 2 },
    emailPillText: { color: theme.subText, fontSize: 14 },
    settingsGroup: { backgroundColor: theme.card, borderRadius: 20, paddingHorizontal: 20, elevation: 3, marginBottom: 20 },
    settingsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16 },
    settingsRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    settingsIconBg: { width: 36, height: 36, borderRadius: 10, backgroundColor: theme.bg, justifyContent: 'center', alignItems: 'center' },
    settingsRowText: { fontSize: 16, color: theme.text },
    settingsRowRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    settingsRowValue: { fontSize: 14, color: theme.subText },
    settingsDivider: { height: 1, backgroundColor: theme.border },
    logoutBtnNew: { backgroundColor: theme.card, padding: 16, borderRadius: 15, alignItems: 'center', borderWidth: 1, borderColor: theme.danger, marginTop: 10 },
    logoutBtnTextNew: { color: theme.danger, fontWeight: 'bold', fontSize: 16 },
    detailHeader: { alignItems: 'center', paddingTop: 30, paddingBottom: 20 },
    detailBigIconWrap: { width: 130, height: 130, borderRadius: 65, backgroundColor: theme.card, justifyContent: 'center', alignItems: 'center', elevation: 5, marginBottom: 16 },
    detailTitle: { fontSize: 28, fontWeight: 'bold', color: theme.text },
    detailSubtitle: { fontSize: 16, color: theme.danger, marginTop: 6, fontWeight: '500' },
    waterGiantBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#2196F3', marginHorizontal: 20, padding: 18, borderRadius: 20, gap: 10, elevation: 4, marginBottom: 10 },
    waterGiantBtnText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    notesSection: { paddingHorizontal: 20, marginTop: 10 },
    noteCard: { backgroundColor: theme.card, borderRadius: 15, marginBottom: 10, overflow: 'hidden', elevation: 2 },
    noteHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
    noteDate: { fontSize: 16, fontWeight: '600', color: theme.text },
    noteContent: { paddingHorizontal: 16, paddingBottom: 16 },
    noteText: { fontSize: 15, color: theme.subText, lineHeight: 22 },
    addNoteBtn: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: theme.card, borderRadius: 15, borderWidth: 1, borderColor: theme.border, borderStyle: 'dashed' },
    addNoteBtnText: { color: theme.primary, fontSize: 16, fontWeight: '500' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
    modalBox: { width: '85%', backgroundColor: theme.card, borderRadius: 20, padding: 20, elevation: 10 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', color: theme.text, marginBottom: 15 },
    modalInput: { backgroundColor: theme.bg, borderRadius: 12, padding: 15, fontSize: 16, color: theme.text, minHeight: 100, textAlignVertical: 'top', marginBottom: 20, borderWidth: 1, borderColor: theme.border },
    modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
    modalCancelBtn: { paddingVertical: 10, paddingHorizontal: 15 },
    modalCancelBtnText: { fontSize: 16, fontWeight: 'bold', color: theme.subText },
    modalSaveBtn: { backgroundColor: theme.primary, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 10 },
    modalSaveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
    themeModalBox: { width: '80%', backgroundColor: theme.card, borderRadius: 20, padding: 20, elevation: 10 },
    themeOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.border },
    themeOptionText: { fontSize: 16, color: theme.text },
    actionModalBox: { width: '90%', backgroundColor: theme.card, borderRadius: 20, padding: 20, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, elevation: 10 },
    actionModalTitle: { fontSize: 20, fontWeight: 'bold', color: theme.text, marginBottom: 5 },
    actionModalSubtitle: { fontSize: 14, color: theme.subText, marginBottom: 20 },
    actionBtnRow: { flexDirection: 'row', width: '100%', justifyContent: 'space-between', gap: 10 },
    actionBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    actionBtnWater: { backgroundColor: theme.primary },
    actionBtnDelete: { backgroundColor: theme.danger + '20' }, // Полупрозрачный красный
    actionBtnTextWhite: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
    actionBtnTextDanger: { color: theme.danger, fontWeight: 'bold', fontSize: 16 },
    aboutModalLogo: { width: 80, height: 80, borderRadius: 40, backgroundColor: theme.bg, justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
});

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
    const [themeName, setThemeNameState] = useState('light');

    useEffect(() => {
        AsyncStorage.getItem('appTheme').then((saved) => {
            if (saved) setThemeNameState(saved);
        });
    }, []);

    const setThemeName = async (name) => {
        setThemeNameState(name);
        await AsyncStorage.setItem('appTheme', name);
    };

    return (
        <ThemeContext.Provider value={{ theme: themes[themeName], themeName, setThemeName }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => useContext(ThemeContext);