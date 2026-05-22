import React, { useEffect, useRef } from 'react';
import {
    Modal, View, Text, TouchableOpacity,
    StyleSheet, Animated, Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';

const { width } = Dimensions.get('window');

export const WaterSuccessModal = ({ visible, plantName, plantIcon, onClose }) => {
    const { theme } = useTheme();

    const scaleAnim = useRef(new Animated.Value(0)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;
    const dropAnim1 = useRef(new Animated.Value(0)).current;
    const dropAnim2 = useRef(new Animated.Value(0)).current;
    const dropAnim3 = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            scaleAnim.setValue(0);
            opacityAnim.setValue(0);
            dropAnim1.setValue(0);
            dropAnim2.setValue(0);
            dropAnim3.setValue(0);

            Animated.parallel([
                Animated.spring(scaleAnim, {
                    toValue: 1,
                    tension: 60,
                    friction: 8,
                    useNativeDriver: true,
                }),
                Animated.timing(opacityAnim, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start();

            const dropAnimation = (anim, delay) =>
                Animated.sequence([
                    Animated.delay(delay),
                    Animated.spring(anim, {
                        toValue: 1,
                        tension: 40,
                        friction: 6,
                        useNativeDriver: true,
                    }),
                ]);

            Animated.parallel([
                dropAnimation(dropAnim1, 200),
                dropAnimation(dropAnim2, 350),
                dropAnimation(dropAnim3, 500),
            ]).start();

            const timer = setTimeout(onClose, 3000);
            return () => clearTimeout(timer);
        }
    }, [visible]);

    const makeDrop = (anim, tx) => ({
        opacity: anim,
        transform: [
            { translateX: tx },
            {
                translateY: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -60],
                }),
            },
            {
                scale: anim.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [0, 1.2, 0.8],
                }),
            },
        ],
    });

    return (
        <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
            <Animated.View style={[styles.overlay, { opacity: opacityAnim }]}>
                <Animated.View
                    style={[
                        styles.card,
                        { backgroundColor: theme.card },
                        { transform: [{ scale: scaleAnim }] },
                    ]}
                >
                    <View style={styles.dropsContainer}>
                        <Animated.Text style={[styles.drop, makeDrop(dropAnim1, -30)]}>
                            💧
                        </Animated.Text>
                        <Animated.Text style={[styles.drop, makeDrop(dropAnim2, 0)]}>
                            💧
                        </Animated.Text>
                        <Animated.Text style={[styles.drop, makeDrop(dropAnim3, 30)]}>
                            💧
                        </Animated.Text>
                    </View>

                    <View style={[styles.iconCircle, { backgroundColor: '#E3F2FD' }]}>
                        <Text style={styles.plantIcon}>{plantIcon}</Text>
                        <View style={styles.checkBadge}>
                            <Ionicons name="checkmark" size={14} color="#fff" />
                        </View>
                    </View>

                    <Text style={[styles.title, { color: theme.text }]}>
                        Полито! 🎉
                    </Text>
                    <Text style={[styles.subtitle, { color: theme.subText }]}>
                        <Text style={{ color: theme.primary, fontWeight: '700' }}>
                            {plantName}
                        </Text>
                        {'\n'}чувствует себя отлично
                    </Text>

                    <ProgressBar duration={3000} color={theme.primary} />

                    <TouchableOpacity
                        style={[styles.btn, { backgroundColor: theme.primary }]}
                        onPress={onClose}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.btnText}>Отлично!</Text>
                    </TouchableOpacity>
                </Animated.View>
            </Animated.View>
        </Modal>
    );
};

const ProgressBar = ({ duration, color }) => {
    const progress = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        progress.setValue(1);
        Animated.timing(progress, {
            toValue: 0,
            duration,
            useNativeDriver: false,
        }).start();
    }, []);

    return (
        <View style={styles.progressTrack}>
            <Animated.View
                style={[
                    styles.progressFill,
                    {
                        backgroundColor: color,
                        width: progress.interpolate({
                            inputRange: [0, 1],
                            outputRange: ['0%', '100%'],
                        }),
                    },
                ]}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    card: {
        width: width * 0.82,
        borderRadius: 28,
        padding: 28,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 10 },
        elevation: 12,
    },
    dropsContainer: {
        flexDirection: 'row',
        height: 50,
        alignItems: 'flex-end',
        marginBottom: 4,
    },
    drop: {
        fontSize: 26,
        position: 'absolute',
        bottom: 0,
    },
    iconCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    plantIcon: {
        fontSize: 54,
    },
    checkBadge: {
        position: 'absolute',
        bottom: 4,
        right: 4,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#4CAF50',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#fff',
    },
    title: {
        fontSize: 26,
        fontWeight: '800',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 15,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 24,
    },
    progressTrack: {
        width: '100%',
        height: 4,
        backgroundColor: '#E0E0E0',
        borderRadius: 2,
        marginBottom: 20,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 2,
    },
    btn: {
        width: '100%',
        paddingVertical: 14,
        borderRadius: 16,
        alignItems: 'center',
    },
    btnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
});