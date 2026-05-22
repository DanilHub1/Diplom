import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
    }),
});

export async function requestPermissionsAsync() {
    try {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        if (Platform.OS === 'android') {
            await Notifications.setNotificationChannelAsync('watering', {
                name: 'Полив растений',
                importance: Notifications.AndroidImportance.HIGH,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#4CAF50',
            });
        }

        return finalStatus === 'granted';
    } catch (e) {
        console.log(e.message);
        return false;
    }
}

const calcDaysLeft = (lastWatered, interval) => {
    const now = new Date();
    const last = new Date(lastWatered);
    const diffDays = Math.floor((now - last) / (1000 * 60 * 60 * 24));
    return Math.max(0, interval - diffDays);
};

export async function cancelPlantNotifications(plantId) {
    try {
        const scheduled = await Notifications.getAllScheduledNotificationsAsync();
        const toCancel = scheduled.filter(n => n.content.data?.plantId === plantId);
        await Promise.all(
            toCancel.map(n => Notifications.cancelScheduledNotificationAsync(n.identifier))
        );
    } catch (e) {
        console.log(e.message);
    }
}

export async function schedulePlantNotification(plant) {
    console.log(`schedulePlantNotification: "${plant.name}"`);
}

export async function rescheduleAllNotifications(plants) {
    try {
        const hasPermission = await requestPermissionsAsync();
        if (!hasPermission) return;

        await Notifications.cancelAllScheduledNotificationsAsync();

        const urgentPlants = plants.filter(p => calcDaysLeft(p.last_watered, p.watering_interval) === 0);

        if (urgentPlants.length === 0) return;

        if (urgentPlants.length > 1) {
            await Notifications.scheduleNotificationAsync({
                content: {
                    title: '🪴 Умный Сад',
                    body: `${urgentPlants.length} растений ждут полива сегодня!`,
                    data: { type: 'multiple' },
                    sound: true,
                },
                trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                    seconds: 3,
                    ...(Platform.OS === 'android' && { channelId: 'watering' }),
                },
            });
            return;
        }

        const plant = urgentPlants[0];
        await Notifications.scheduleNotificationAsync({
            content: {
                title: '🪴 Умный Сад',
                body: `${plant.icon} "${plant.name}" хочет пить!`,
                data: { plantId: plant.id },
                sound: true,
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                seconds: 3,
                ...(Platform.OS === 'android' && { channelId: 'watering' }),
            },
        });
    } catch (e) {
        console.log(e.message);
    }
}