import React, { useState, useEffect } from "react";
import { Refine } from "@refinedev/core";
import { DevtoolsPanel, DevtoolsProvider } from "@refinedev/devtools";
import { RefineKbar, RefineKbarProvider } from "@refinedev/kbar";

import routerProvider, {
    DocumentTitleHandler,
    UnsavedChangesNotifier,
} from "@refinedev/react-router";
import { BrowserRouter, Outlet, Route, Routes } from "react-router";
import "./App.css";
import { Toaster } from "./components/refine-ui/notification/toaster";
import { useNotificationProvider } from "./components/refine-ui/notification/use-notification-provider";
import { ThemeProvider } from "./components/refine-ui/theme/theme-provider";
import { dataProvider } from "./providers/data";

import { useWebSocket } from "./hooks/useWebSocket";

import { Cpu, Home, History, User } from "lucide-react";

import Dashboard from "@/pages/dashboard.tsx";
import { Layout } from "@/components/refine-ui/layout/layout.tsx";
import SensorsHistoryList from "@/pages/sensors/list.tsx";
import ActionHistoryList from "@/pages/actions/list.tsx";
import ProfilePage from "@/pages/profile.tsx";

// ==========================================
// ĐỊNH NGHĨA KIỂU DỮ LIỆU
// ==========================================
interface ChartDataPoint {
    time: string;
    rawTime: number;
    Temperature?: number;
    Humidity?: number;
    Light?: number;
    [key: string]: string | number | undefined;
}
interface ActionItem { deviceName: string; actionType: string; }
interface SensorItem { code: string; sensor_type: string; value: string; time: string; }

function App() {
    // ==========================================
    // KHAI BÁO STATE QUẢN LÝ DỮ LIỆU DASHBOARD Ở ĐÂY
    // ==========================================
    const socket = useWebSocket();

    const [fanOn, setFanOn] = useState(false);
    const [lightOn, setLightOn] = useState(false);
    const [pumpOn, setPumpOn] = useState(false);

    const [currentTemp, setCurrentTemp] = useState("--");
    const [currentHum, setCurrentHum] = useState("--");
    const [currentLight, setCurrentLight] = useState("--");

    const [realChartData, setRealChartData] = useState<ChartDataPoint[]>([]);

    // EFFECT 1: Lấy dữ liệu cũ khi mới mở Web
    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                const resAction = await fetch("http://localhost:5000/api/actions?_start=0&_end=50");
                if (resAction.ok) {
                    const historyData = await resAction.json();
                    const latestFan = historyData.find((item: ActionItem) => item.deviceName === 'Smart Fan');
                    if (latestFan) setFanOn(latestFan.actionType === 'On');

                    const latestLight = historyData.find((item: ActionItem) => item.deviceName === 'LED Light');
                    if (latestLight) setLightOn(latestLight.actionType === 'On');

                    const latestPump = historyData.find((item: ActionItem) => item.deviceName === 'Water Pump');
                    if (latestPump) setPumpOn(latestPump.actionType === 'On');
                }

                const resSensor = await fetch("http://localhost:5000/api/sensors?_start=0&_end=30");
                if (resSensor.ok) {
                    const sensorData = await resSensor.json();
                    const latestTemp = sensorData.find((item: SensorItem) => item.sensor_type === 'Temperature');
                    const latestHum = sensorData.find((item: SensorItem) => item.sensor_type === 'Humidity');
                    const latestLight = sensorData.find((item: SensorItem) => item.sensor_type === 'Light');

                    if (latestTemp) setCurrentTemp(latestTemp.value.replace(' °C', ''));
                    if (latestHum) setCurrentHum(latestHum.value.replace(' %', ''));
                    if (latestLight) setCurrentLight(latestLight.value.replace(' Lux', ''));

                    const grouped = sensorData.reduce((acc: Record<string, ChartDataPoint>, curr: SensorItem) => {
                        if (!acc[curr.code]) {
                            const date = new Date(curr.time);
                            const timeStr = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`;
                            acc[curr.code] = { time: timeStr, rawTime: date.getTime() };
                        }
                        acc[curr.code][curr.sensor_type] = parseFloat(curr.value.replace(/[^\d.-]/g, ''));
                        return acc;
                    }, {} as Record<string, ChartDataPoint>);

                    const chartArray = (Object.values(grouped) as ChartDataPoint[])
                        .sort((a, b) => a.rawTime - b.rawTime)
                        .slice(-10);

                    setRealChartData(chartArray);
                }
            } catch (error) {
                console.error("Lỗi tải dữ liệu ban đầu:", error);
            }
        };

        void fetchInitialData();
    }, []);

    // EFFECT 2: Lắng nghe WebSocket Real-time
    useEffect(() => {
        if (!socket) return;

        const handleNewSensor = (data: { temperature?: number; humidity?: number; light?: number; time: string }) => {
            if (data.temperature !== undefined) setCurrentTemp(String(data.temperature));
            if (data.humidity !== undefined) setCurrentHum(String(data.humidity));

            if (data.light !== undefined) setCurrentLight(String(data.light));

            const date = new Date(data.time);
            const timeStr = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`;

            const newPoint: ChartDataPoint = {
                time: timeStr,
                rawTime: date.getTime(),
                Temperature: data.temperature,
                Humidity: data.humidity,
                Light: data.light
            };

            setRealChartData(prevData => {
                const updatedData = [...prevData, newPoint];
                return updatedData.slice(-10);
            });
        };

        const handleNewAction = (data: { deviceName: string; actionType: string }) => {
            if (data.deviceName === 'Smart Fan') setFanOn(data.actionType === 'On');
            if (data.deviceName === 'LED Light') setLightOn(data.actionType === 'On');
            if (data.deviceName === 'Water Pump') setPumpOn(data.actionType === 'On');
        };

        socket.on('new_sensor_data', handleNewSensor);
        socket.on('new_action_data', handleNewAction);

        return () => {
            socket.off('new_sensor_data', handleNewSensor);
            socket.off('new_action_data', handleNewAction);
        };
    }, [socket]);

    return (
        <BrowserRouter>
            <RefineKbarProvider>
                <ThemeProvider>
                    <DevtoolsProvider>
                        <Refine
                            dataProvider={dataProvider}
                            notificationProvider={useNotificationProvider()}
                            routerProvider={routerProvider}
                            options={{
                                syncWithLocation: true,
                                warnWhenUnsavedChanges: true,
                                projectId: "rglOvM-U7gxm9-7hccgi",
                            }}
                            resources={[
                                { name: 'dashboard', list: '/', meta: { label: 'Dashboard', icon: <Home /> } },
                                { name: 'actions', list: '/actions', meta: { label: 'Action History', icon: <History /> } },
                                { name: 'sensors', list: '/sensors', meta: { label: 'Sensor History', icon: <Cpu /> } },
                                { name: 'profile', list: '/profile', meta: { label: 'Profile', icon: <User /> } }
                            ]}
                        >
                            <Routes>
                                <Route element={<Layout><Outlet /></Layout>}>
                                    {/* TRUYỀN DỮ LIỆU XUỐNG DASHBOARD QUA PROPS */}
                                    <Route path="/" element={
                                        <Dashboard
                                            fanOn={fanOn} setFanOn={setFanOn}
                                            lightOn={lightOn} setLightOn={setLightOn}
                                            pumpOn={pumpOn} setPumpOn={setPumpOn}
                                            currentTemp={currentTemp}
                                            currentHum={currentHum}
                                            currentLight={currentLight}
                                            realChartData={realChartData}
                                        />
                                    } />
                                    <Route path="actions" element={<ActionHistoryList />} />
                                    <Route path="sensors" element={<SensorsHistoryList />} />
                                    <Route path="profile" element={<ProfilePage />} />
                                </Route>
                            </Routes>

                            <Toaster />
                            <RefineKbar />
                            <UnsavedChangesNotifier />
                            <DocumentTitleHandler />
                        </Refine>
                        <DevtoolsPanel />
                    </DevtoolsProvider>
                </ThemeProvider>
            </RefineKbarProvider>
        </BrowserRouter>
    );
}

export default App;