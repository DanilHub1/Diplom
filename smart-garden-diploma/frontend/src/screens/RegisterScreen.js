import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Modal, ScrollView } from 'react-native';
import Checkbox from 'expo-checkbox';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = 'http://45.153.68.194:3000';

const TERMS_TEXT =
  `ПОЛИТИКА ОБРАБОТКИ ПЕРСОНАЛЬНЫХ ДАННЫХ (152-ФЗ)\n\n` +
  `1. Общие положения\n` +
  `Пользователь, проходя процедуру регистрации или авторизации в мобильном приложении для управления уходом за растениями, подтверждает своё согласие на обработку персональных данных в соответствии с требованиями Федерального закона Российской Федерации №152-ФЗ от 27.07.2006 «О персональных данных».\n\n` +
  `2. Состав и цели обработки данных\n` +
  `В рамках работы приложения осуществляется сбор и обработка минимально необходимой информации, включающей адрес электронной почты и пароль пользователя. Предоставленные данные используются исключительно для:\n` +
  `  • обеспечения функционирования системы;\n` +
  `  • создания и идентификации учётной записи пользователя;\n` +
  `  • выполнения процедуры авторизации;\n` +
  `  • сохранения пользовательских настроек;\n` +
  `  • предоставления доступа к функциональным возможностям приложения.\n\n` +
  `3. Использование адреса электронной почты\n` +
  `Адрес электронной почты используется для идентификации пользователя в системе, обеспечения возможности восстановления доступа к учётной записи, а также для отправки сервисных уведомлений при необходимости.\n\n` +
  `4. Защита пароля\n` +
  `Пароль пользователя не хранится в открытом виде и проходит процедуру защищённой обработки с применением современных методов хеширования и шифрования, что обеспечивает безопасность хранения данных.\n\n` +
  `5. Конфиденциальность\n` +
  `Обработка персональных данных осуществляется с соблюдением принципов конфиденциальности и безопасности. Полученные данные не передаются третьим лицам и используются исключительно в целях обеспечения функционирования приложения.\n\n` +
  `6. Согласие пользователя\n` +
  `Пользователь подтверждает своё согласие с условиями обработки персональных данных путём установки отметки в соответствующем поле при регистрации или авторизации в приложении.\n\n` +
  `— Конец документа. Теперь вы можете принять условия —`;

export const RegisterScreen = ({ navigation }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoginMode, setIsLoginMode] = useState(false);
    const [isAgreed, setAgreed] = useState(false);
    
    // Состояния для модалки 152-ФЗ
    const [showTermsModal, setShowTermsModal] = useState(false);
    const [isScrolledToBottom, setIsScrolledToBottom] = useState(false);

    const handleScroll = (event) => {
        const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
        const paddingToBottom = 20;
        // Если пользователь докрутил до конца (с учетом небольшой погрешности)
        if (layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom) {
        setIsScrolledToBottom(true);
        }
    };

    const openTerms = () => {
        setIsScrolledToBottom(false); // Сбрасываем скролл при новом открытии
        setShowTermsModal(true);
    };

    const handleAuth = async () => {
        if (!email || !password) {
        Alert.alert("Ошибка", "Заполните все поля.");
        return;
        }
        
        if (!isLoginMode && !isAgreed) {
        Alert.alert("Внимание", "Необходимо прочитать и согласиться с условиями обработки ПД.");
        return;
        }

        try {
        const endpoint = isLoginMode ? '/api/auth/login' : '/api/auth/register';
        const bodyData = isLoginMode ? { email, password } : { email, password, agreedToTerms: isAgreed };

        const response = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bodyData),
        });

        const data = await response.json();

        if (!response.ok) {
            Alert.alert("Ошибка", data.error || "Неверные данные");
            return;
        }

        await AsyncStorage.setItem('userToken', data.token);
        navigation.replace('Main');
        } catch (error) {
        Alert.alert("Ошибка сети", "Не удаётся подключиться к серверу.");
        }
    };

    return (
        <View style={styles.container}>
        
        {/* --- МОДАЛКА 152-ФЗ СО СКРОЛЛОМ --- */}
        <Modal visible={showTermsModal} transparent={true} animationType="slide">
            <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
                <Text style={styles.modalTitle}>Политика конфиденциальности</Text>
                
                <View style={styles.scrollArea}>
                <ScrollView 
                    onScroll={handleScroll} 
                    scrollEventThrottle={16}
                    showsVerticalScrollIndicator={true}
                >
                    <Text style={styles.modalText}>{TERMS_TEXT}</Text>
                </ScrollView>
                </View>

                <View style={styles.modalButtons}>
                <TouchableOpacity onPress={() => setShowTermsModal(false)} style={styles.cancelBtn}>
                    <Text style={styles.cancelBtnText}>Отмена</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                    style={[styles.confirmBtn, !isScrolledToBottom && { backgroundColor: '#ccc' }]} 
                    disabled={!isScrolledToBottom}
                    onPress={() => {
                    setAgreed(true);
                    setShowTermsModal(false);
                    }}
                >
                    <Text style={styles.confirmBtnText}>Принять</Text>
                </TouchableOpacity>
                </View>
            </View>
            </View>
        </Modal>

        <View style={styles.header}>
            <Ionicons name="leaf" size={60} color="#4CAF50" />
            <Text style={styles.title}>Умный Сад</Text>
        </View>

        <View style={styles.form}>
            <TextInput style={styles.input} placeholder="E-mail" placeholderTextColor="#888" value={email} onChangeText={setEmail} autoCapitalize="none" />
            <TextInput style={styles.input} placeholder="Пароль" placeholderTextColor="#888" secureTextEntry value={password} onChangeText={setPassword} />
            
            {!isLoginMode && (
            <TouchableOpacity style={styles.checkboxContainer} onPress={openTerms} activeOpacity={0.7}>
                <Checkbox value={isAgreed} onValueChange={() => isAgreed ? setAgreed(false) : openTerms()} color={isAgreed ? '#4CAF50' : undefined} />
                <Text style={styles.checkboxLabel}>Я согласен на обработку персональных данных (152-ФЗ)</Text>
            </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.button} onPress={handleAuth}>
            <Text style={styles.buttonText}>{isLoginMode ? 'Войти' : 'Зарегистрироваться'}</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setIsLoginMode(!isLoginMode)} style={{ marginTop: 20 }}>
            <Text style={{ color: '#4CAF50', textAlign: 'center' }}>
                {isLoginMode ? 'Нет аккаунта? Создать' : 'Уже есть аккаунт? Войти'}
            </Text>
            </TouchableOpacity>
        </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAF8', justifyContent: 'center', padding: 20 },
    header: { alignItems: 'center', marginBottom: 40 },
    title: { fontSize: 32, fontWeight: 'bold', color: '#333' },
    form: { backgroundColor: '#fff', padding: 20, borderRadius: 20, elevation: 5 },
    input: { backgroundColor: '#F5F5F5', padding: 15, borderRadius: 10, marginBottom: 15, color: '#000' },
    checkboxContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, paddingRight: 20 },
    checkboxLabel: { marginLeft: 10, color: '#555', fontSize: 14, flexShrink: 1, textDecorationLine: 'underline' },
    button: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 10, alignItems: 'center' },
    buttonText: { color: '#fff', fontWeight: 'bold' },
    
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    modalBox: { width: '90%', height: '70%', backgroundColor: '#fff', padding: 20, borderRadius: 20 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
    scrollArea: { flex: 1, backgroundColor: '#F5F5F5', borderRadius: 10, padding: 15, marginBottom: 15 },
    modalText: { color: '#333', fontSize: 14, lineHeight: 22 },
    modalButtons: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
    confirmBtn: { flex: 1, backgroundColor: '#4CAF50', padding: 15, borderRadius: 10, alignItems: 'center' },
    confirmBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
    cancelBtn: { flex: 1, backgroundColor: '#F0F0F0', padding: 15, borderRadius: 10, alignItems: 'center' },
    cancelBtnText: { color: '#333', fontWeight: 'bold', fontSize: 16 }
});