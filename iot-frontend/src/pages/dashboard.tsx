import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Thermometer, CloudRain, Sun, Fan, Lightbulb, Droplet, Loader2 } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useWebSocket } from "@/hooks/useWebSocket";

interface DashboardPageProps {
    fanOn: boolean; setFanOn: React.Dispatch<React.SetStateAction<boolean>>;
    lightOn: boolean; setLightOn: React.Dispatch<React.SetStateAction<boolean>>;
    pumpOn: boolean; setPumpOn: React.Dispatch<React.SetStateAction<boolean>>;
    currentTemp: string;
    currentHum: string;
    currentLight: string;
    realChartData: any[];
}

const getTempStyle = (val: string) => {
    const t = parseFloat(val);
    if (isNaN(t)) return { text: "text-gray-900", cardBg: "bg-white border-gray-100", iconBg: "bg-teal-50", iconText: "text-teal-500" };
    if (t < 20) return { text: "text-blue-600", cardBg: "bg-blue-50 border-blue-200", iconBg: "bg-blue-100", iconText: "text-blue-600" };
    if (t > 30) return { text: "text-red-600", cardBg: "bg-red-50 border-red-200", iconBg: "bg-red-100", iconText: "text-red-600" };
    return { text: "text-teal-600", cardBg: "bg-teal-50 border-teal-200", iconBg: "bg-teal-100", iconText: "text-teal-600" };
};

const getHumStyle = (val: string) => {
    const h = parseFloat(val);
    if (isNaN(h)) return { text: "text-gray-900", cardBg: "bg-white border-gray-100", iconBg: "bg-indigo-50", iconText: "text-indigo-500" };
    if (h < 50) return { text: "text-orange-500", cardBg: "bg-orange-50 border-orange-200", iconBg: "bg-orange-100", iconText: "text-orange-500" };
    if (h > 80) return { text: "text-purple-600", cardBg: "bg-purple-50 border-purple-200", iconBg: "bg-purple-100", iconText: "text-purple-600" };
    return { text: "text-indigo-600", cardBg: "bg-indigo-50 border-indigo-200", iconBg: "bg-indigo-100", iconText: "text-indigo-600" };
};

const getLightStyle = (val: string) => {
    const l = parseFloat(val);
    if (isNaN(l)) return { text: "text-gray-900", cardBg: "bg-white border-gray-100", iconBg: "bg-yellow-50", iconText: "text-yellow-500" };
    if (l < 200) return { text: "text-slate-600", cardBg: "bg-slate-50 border-slate-200", iconBg: "bg-slate-100", iconText: "text-slate-600" };
    if (l > 800) return { text: "text-rose-500", cardBg: "bg-rose-50 border-rose-200", iconBg: "bg-rose-100", iconText: "text-rose-500" };
    return { text: "text-yellow-600", cardBg: "bg-yellow-50 border-yellow-200", iconBg: "bg-yellow-100", iconText: "text-yellow-600" };
};

const DashboardPage: React.FC<DashboardPageProps> = ({
                                                         fanOn, lightOn, pumpOn,
                                                         currentTemp, currentHum, currentLight, realChartData
                                                     }) => {
    const socket = useWebSocket();
    const [currentTime, setCurrentTime] = useState(new Date());

    // STATE QUẢN LÝ CHẾ ĐỘ AUTO
    const [autoFan, setAutoFan] = useState(false);
    const [autoLight, setAutoLight] = useState(false);
    const [autoPump, setAutoPump] = useState(false);

    // STATE QUẢN LÝ TRẠNG THÁI WAITING CHO TỪNG THIẾT BỊ
    const [pendingDevices, setPendingDevices] = useState<Record<string, boolean>>({
        "Smart Fan": false,
        "LED Light": false,
        "Water Pump": false
    });

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    // LẮNG NGHE XÁC NHẬN TỪ MẠCH VẬT LÝ QUA WEBSOCKET
    useEffect(() => {
        if (!socket) return;

        const handleAck = (data: { deviceName: string; actionType: string }) => {
            // Tắt biểu tượng Waiting sau 1.5s để nhìn rõ hiệu ứng
            setTimeout(() => {
                setPendingDevices(prev => ({ ...prev, [data.deviceName]: false }));
            }, 1500);
        };

        socket.on('new_action_data', handleAck);
        return () => {
            socket.off('new_action_data', handleAck);
        };
    }, [socket]);

    // HÀM GỬI LỆNH XUỐNG MẠCH (ĐÃ SỬA THÀNH STRICT MODE)
    const handleDeviceToggle = async (deviceName: string, currentState: boolean) => {
        const actionType = !currentState ? "On" : "Off";

        // 1. CHỈ BẬT TRẠNG THÁI WAITING, KHÔNG ĐỔI TRẠNG THÁI CÔNG TẮC
        setPendingDevices(prev => ({ ...prev, [deviceName]: true }));

        try {
            const response = await fetch("http://localhost:5000/api/actions/control", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ deviceName, actionType }),
            });

            if (!response.ok) throw new Error("API Failed");

            // 2. Timeout: Nếu 5s sau mạch không hồi đáp (mất điện, rớt mạng) -> Báo lỗi
            setTimeout(() => {
                setPendingDevices(prev => {
                    if (prev[deviceName]) {
                        alert(`⏳ Thiết bị ${deviceName} không phản hồi! (Timeout)`);
                        return { ...prev, [deviceName]: false };
                    }
                    return prev;
                });
            }, 5000);

        } catch (error) {
            console.error("Lỗi mạng:", error);
            setPendingDevices(prev => ({ ...prev, [deviceName]: false }));
            alert(`❌ Mất kết nối đến Server!`);
        }
    };

    // BỘ NÃO AUTO
    useEffect(() => {
        if (autoFan && currentTemp !== "--" && !pendingDevices["Smart Fan"]) {
            const t = parseFloat(currentTemp);
            if (t > 30 && !fanOn) handleDeviceToggle("Smart Fan", false);
            else if (t <= 30 && fanOn) handleDeviceToggle("Smart Fan", true);
        }
        if (autoPump && currentHum !== "--" && !pendingDevices["Water Pump"]) {
            const h = parseFloat(currentHum);
            if (h < 50 && !pumpOn) handleDeviceToggle("Water Pump", false);
            else if (h >= 50 && pumpOn) handleDeviceToggle("Water Pump", true);
        }
        if (autoLight && currentLight !== "--" && !pendingDevices["LED Light"]) {
            const l = parseFloat(currentLight);
            if (l < 200 && !lightOn) handleDeviceToggle("LED Light", false);
            else if (l >= 200 && lightOn) handleDeviceToggle("LED Light", true);
        }
    }, [currentTemp, currentHum, currentLight, autoFan, autoPump, autoLight, fanOn, pumpOn, lightOn, pendingDevices]);

    const tempStyle = getTempStyle(currentTemp);
    const humStyle = getHumStyle(currentHum);
    const lightStyle = getLightStyle(currentLight);

    return (
        // ĐIỂM QUAN TRỌNG: h-[calc(100vh-80px)] và flex flex-col để khóa chiều cao và ép các khối con co giãn
        <div className="p-2 sm:p-4 w-full max-w-7xl mx-auto flex flex-col h-[calc(100vh-80px)] overflow-hidden">

            {/* TIÊU ĐỀ: Bị ép không được co lại (shrink-0) */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-4 shrink-0">
                <h1 className="text-2xl font-bold text-gray-900">Your Dashboard today</h1>
                <div className="text-gray-500 font-medium text-sm mt-2 sm:mt-0 bg-white px-3 py-1.5 rounded-lg border border-gray-100 shadow-sm">
                    {currentTime.toLocaleTimeString('vi-VN')} - {currentTime.toLocaleDateString('vi-VN')}
                </div>
            </div>

            {/* 3 THẺ SENSOR NHỎ GỌN LẠI (shrink-0) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 shrink-0">
                <Card className={`shadow-sm border-2 rounded-xl transition-all duration-500 ${tempStyle.cardBg}`}>
                    <CardContent className="p-4 flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors duration-500 ${tempStyle.iconBg} ${tempStyle.iconText}`}><Thermometer size={24} /></div>
                        <div>
                            <p className="text-gray-500 text-xs font-medium mb-0.5">Temperature</p>
                            <h3 className={`text-2xl font-bold transition-colors duration-500 ${tempStyle.text}`}>{currentTemp}°C</h3>
                        </div>
                    </CardContent>
                </Card>
                <Card className={`shadow-sm border-2 rounded-xl transition-all duration-500 ${humStyle.cardBg}`}>
                    <CardContent className="p-4 flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors duration-500 ${humStyle.iconBg} ${humStyle.iconText}`}><CloudRain size={24} /></div>
                        <div>
                            <p className="text-gray-500 text-xs font-medium mb-0.5">Humidity</p>
                            <h3 className={`text-2xl font-bold transition-colors duration-500 ${humStyle.text}`}>{currentHum}%</h3>
                        </div>
                    </CardContent>
                </Card>
                <Card className={`shadow-sm border-2 rounded-xl transition-all duration-500 ${lightStyle.cardBg}`}>
                    <CardContent className="p-4 flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors duration-500 ${lightStyle.iconBg} ${lightStyle.iconText}`}><Sun size={24} /></div>
                        <div>
                            <p className="text-gray-500 text-xs font-medium mb-0.5">Light Intensity</p>
                            <h3 className={`text-2xl font-bold transition-colors duration-500 ${lightStyle.text}`}>{currentLight} Lux</h3>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* KHU VỰC DƯỚI: Co giãn linh hoạt lấp đầy phần thừa (flex-1 min-h-0) */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 flex-1 min-h-0">

                {/* CHART CARD */}
                <Card className="shadow-sm border border-gray-100 rounded-xl xl:col-span-2 flex flex-col h-full overflow-hidden">
                    <CardContent className="p-4 flex flex-col flex-1 min-h-0">
                        <h3 className="text-lg font-bold text-gray-900 mb-2 shrink-0">Real-time Sensor Data</h3>

                        {/* Wrapper bọc Recharts bắt buộc phải có flex-1 và min-h-0 thì chart mới tự ép vào khung */}
                        <div className="flex-1 w-full min-h-0">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={realChartData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                                    <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} dy={10} />
                                    <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} domain={['auto', 'auto']} />
                                    <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fill: '#eab308', fontSize: 12}} domain={['auto', 'auto']} />
                                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                    <Line yAxisId="left" type="monotone" dataKey="Temperature" stroke="#2dd4bf" strokeWidth={3} dot={false} activeDot={{ r: 6 }} isAnimationActive={false} />
                                    <Line yAxisId="left" type="monotone" dataKey="Humidity" stroke="#312e81" strokeWidth={3} dot={false} activeDot={{ r: 6 }} isAnimationActive={false} />
                                    <Line yAxisId="right" type="monotone" dataKey="Light" stroke="#eab308" strokeWidth={3} dot={false} activeDot={{ r: 6 }} isAnimationActive={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="flex justify-center gap-6 mt-3 shrink-0 text-xs text-gray-600 font-medium">
                            <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#2dd4bf]"></span> Temperature</div>
                            <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#312e81]"></span> Humidity</div>
                            <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#eab308]"></span> Light</div>
                        </div>
                    </CardContent>
                </Card>

                {/* CONTROLS CARD */}
                <Card className="shadow-sm border border-gray-100 rounded-xl flex flex-col h-full overflow-hidden">
                    <CardContent className="p-4 flex flex-col flex-1 overflow-y-auto">
                        <h3 className="text-lg font-bold text-gray-900 mb-4 shrink-0">Device Controls</h3>
                        <div className="space-y-3">

                            {/* Smart Fan */}
                            <div className="p-3 bg-gray-50 border border-gray-100 rounded-lg">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2 text-gray-700 font-semibold text-sm"><Fan className="w-4 h-4 text-teal-500" /> Smart Fan</div>
                                    <div className="flex items-center gap-2">
                                        {/* GIAO DIỆN TRẠNG THÁI WAITING */}
                                        {pendingDevices["Smart Fan"] && (
                                            <div className="flex items-center gap-1.5 bg-orange-100 px-2 py-1 rounded text-orange-600">
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                <span className="text-[11px] font-bold">Waiting...</span>
                                            </div>
                                        )}
                                        <Switch checked={fanOn} onCheckedChange={() => handleDeviceToggle("Smart Fan", fanOn)} disabled={autoFan || pendingDevices["Smart Fan"]} className="scale-90" />
                                    </div>
                                </div>
                                <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                                    <span className="text-[11px] font-medium text-gray-500">Auto Mode ({'>'} 30°C)</span>
                                    <Switch checked={autoFan} onCheckedChange={setAutoFan} className="scale-75 origin-right data-[state=checked]:bg-teal-500" />
                                </div>
                            </div>

                            {/* LED Light */}
                            <div className="p-3 bg-gray-50 border border-gray-100 rounded-lg">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2 text-gray-700 font-semibold text-sm"><Lightbulb className="w-4 h-4 text-yellow-500" /> LED Light</div>
                                    <div className="flex items-center gap-2">
                                        {pendingDevices["LED Light"] && (
                                            <div className="flex items-center gap-1.5 bg-orange-100 px-2 py-1 rounded text-orange-600">
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                <span className="text-[11px] font-bold">Waiting...</span>
                                            </div>
                                        )}
                                        <Switch checked={lightOn} onCheckedChange={() => handleDeviceToggle("LED Light", lightOn)} className="data-[state=checked]:bg-[#E93B5B] scale-90" disabled={autoLight || pendingDevices["LED Light"]} />
                                    </div>
                                </div>
                                <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                                    <span className="text-[11px] font-medium text-gray-500">Auto Mode ({'<'} 200 Lux)</span>
                                    <Switch checked={autoLight} onCheckedChange={setAutoLight} className="scale-75 origin-right data-[state=checked]:bg-yellow-500" />
                                </div>
                            </div>

                            {/* Water Pump */}
                            <div className="p-3 bg-gray-50 border border-gray-100 rounded-lg">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2 text-gray-700 font-semibold text-sm"><Droplet className="w-4 h-4 text-blue-500" /> Water Pump</div>
                                    <div className="flex items-center gap-2">
                                        {pendingDevices["Water Pump"] && (
                                            <div className="flex items-center gap-1.5 bg-orange-100 px-2 py-1 rounded text-orange-600">
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                <span className="text-[11px] font-bold">Waiting...</span>
                                            </div>
                                        )}
                                        <Switch checked={pumpOn} onCheckedChange={() => handleDeviceToggle("Water Pump", pumpOn)} disabled={autoPump || pendingDevices["Water Pump"]} className="scale-90" />
                                    </div>
                                </div>
                                <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                                    <span className="text-[11px] font-medium text-gray-500">Auto Mode ({'<'} 50%)</span>
                                    <Switch checked={autoPump} onCheckedChange={setAutoPump} className="scale-75 origin-right data-[state=checked]:bg-blue-500" />
                                </div>
                            </div>

                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default DashboardPage;