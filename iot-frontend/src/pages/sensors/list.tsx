import React, { useMemo, useState, useEffect } from 'react'
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DataTable } from "@/components/refine-ui/data-table/data-table.tsx";
import { useTable } from "@refinedev/react-table";
import { ColumnDef } from "@tanstack/react-table"
import { Search, Filter, X, ChevronDown, ChevronUp, Activity, Calendar } from "lucide-react";
import { formatTime } from "@/utils/format";

// IMPORT HOOK WEBSOCKET VÀ USEINVALIDATE CỦA REFINE
import { useWebSocket } from "@/hooks/useWebSocket";
import { useInvalidate } from "@refinedev/core";

export interface SensorRecord {
    id: string;
    code: string;
    sensorType: string;
    value: string;
    time: string;
}

const SensorHistoryList = () => {
    // KHỞI TẠO ĐƯỜNG ỐNG VÀ HOOK CẬP NHẬT
    const socket = useWebSocket();
    const invalidate = useInvalidate();

    const [searchQuery, setSearchQuery] = useState("");
    const [showAdvanced, setShowAdvanced] = useState(false);

    const [exactTime, setExactTime] = useState("");
    const [startTime, setStartTime] = useState("");
    const [endTime, setEndTime] = useState("");

    const table = useTable<SensorRecord>({
        refineCoreProps: {
            resource: 'sensors',
            pagination: { pageSize: 10, mode: 'server'},
            filters: { mode: 'server', initial: [] },
            sorters: { mode: 'server', initial: [] },
        },
        columns: useMemo<ColumnDef<SensorRecord>[]>(
            () => [
                { id: 'id', accessorKey: 'id', header: () => <span className="font-semibold">ID</span>, cell: ({ getValue }) => <span className="text-gray-700">{getValue<string>()}</span>, enableSorting: false },
                { id: 'code', accessorKey: 'code', header: () => <span className="font-semibold">Code</span>, cell: ({ getValue }) => <span className="font-medium text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">{getValue<string>()}</span>, enableSorting: true },
                { id: 'sensorType', accessorKey: 'sensorType', header: () => <span className="font-semibold">Sensor Type</span>, cell: ({ getValue }) => {
                        const type = getValue<string>();
                        if (type === 'Temperature') return <span className="font-bold text-teal-600">{type}</span>;
                        if (type === 'Humidity') return <span className="font-bold text-blue-600">{type}</span>;
                        return <span className="font-bold text-yellow-600">{type}</span>;
                    }, enableSorting: true
                },
                { id: 'value', accessorKey: 'value', header: () => <span className="font-semibold">Value</span>, cell: ({ getValue }) => <span className="text-gray-900 font-bold">{getValue<string>()}</span>, enableSorting: true },
                { id: 'time', accessorKey: 'time', header: () => <span className="font-semibold">Time</span>, cell: ({ getValue }) => <span className="text-gray-700">{formatTime(getValue<string>())}</span>, enableSorting: true },
                { id: 'action', header: () => <span className="font-semibold">Action</span>, cell: () => <button className="text-gray-500 hover:text-indigo-600 transition-colors"><Activity className="w-5 h-5" /></button>, enableSorting: false }
            ],
            []
        ),
    });

    const { setFilters } = table.refineCore;

    // ==========================================
    // LẮNG NGHE WEBSOCKET & CẬP NHẬT BẢNG
    // ==========================================
    useEffect(() => {
        if (!socket) return;

        const handleNewSensor = () => {
            // Yêu cầu Refine tự động tải lại danh sách sensors
            invalidate({
                resource: "sensors",
                invalidates: ["list"],
            });
        };

        socket.on('new_sensor_data', handleNewSensor);

        return () => {
            socket.off('new_sensor_data', handleNewSensor);
        };
    }, [socket, invalidate]);

    // TÌM KIẾM CHUNG (Search bar)
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            setFilters([{ field: "q", operator: "eq", value: searchQuery ? searchQuery : undefined }], "merge");
        }, 500);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, setFilters]);

    // HÀM LỌC LOẠI CẢM BIẾN
    const handleTypeFilter = (value: string) => {
        setFilters([{ field: "sensorType", operator: "eq", value: value === "all" ? undefined : value }], "merge");
    };

    // HÀM LỌC THỜI GIAN
    const handleTimeFilter = (field: 'time' | 'time_gte' | 'time_lte', value: string, operator: 'eq' | 'gte' | 'lte') => {
        setFilters([{ field: field, operator: operator, value: value || undefined }], "merge");
    };

    // HÀM XÓA MỌI BỘ LỌC
    const handleClearFilters = () => {
        setSearchQuery("");
        setExactTime("");
        setStartTime("");
        setEndTime("");
        setFilters([], "replace");
    };

    return (
        <div className="p-2 sm:p-6 w-full max-w-7xl mx-auto">
            <h1 className="text-3xl font-bold text-gray-900 mb-8 mt-2">Sensor History</h1>

            <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                        type="text"
                        placeholder="Search by Code or Value..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 h-10 shadow-sm"
                    />
                </div>

                <button
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    className={`flex items-center gap-2 px-4 py-2 border rounded-md text-sm font-medium transition-colors shadow-sm ${showAdvanced ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}`}
                >
                    <Filter className="w-4 h-4" />
                    Advanced Filters
                    {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
            </div>

            {/* --- KHU VỰC LỌC NÂNG CAO CÓ CHỨA THỜI GIAN --- */}
            {showAdvanced && (
                <div className="p-4 mb-6 bg-gray-50 border border-gray-200 rounded-xl flex flex-col gap-4 animate-in slide-in-from-top-2 fade-in">

                    {/* HÀNG 1: Loại Cảm biến & Thời gian chính xác */}
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="flex-1">
                            <label className="flex text-xs font-semibold text-gray-500 mb-1.5 uppercase items-center gap-1">Sensor Type</label>
                            <Select onValueChange={handleTypeFilter}>
                                <SelectTrigger className="h-10 bg-white shadow-sm"><SelectValue placeholder="All Types" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Types</SelectItem>
                                    <SelectItem value="Temperature">Temperature</SelectItem>
                                    <SelectItem value="Humidity">Humidity</SelectItem>
                                    <SelectItem value="Light">Light Intensity</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex-1">
                            <label className="flex text-xs font-semibold text-gray-500 mb-1.5 uppercase items-center gap-1">Exact Time (Match)</label>
                            <Input
                                type="datetime-local"
                                className="h-10 bg-white shadow-sm"
                                value={exactTime}
                                onChange={(e) => {
                                    setExactTime(e.target.value);
                                    handleTimeFilter('time', e.target.value, 'eq');
                                }}
                            />
                        </div>
                    </div>

                    {/* HÀNG 2: Khoảng thời gian (Từ -> Đến) */}
                    <div className="flex flex-col md:flex-row gap-4 items-end">
                        <div className="flex-1">
                            <label className="flex text-xs font-semibold text-gray-500 mb-1.5 uppercase items-center gap-1"><Calendar className="w-3 h-3"/> From Time</label>
                            <Input
                                type="datetime-local"
                                className="h-10 bg-white shadow-sm"
                                value={startTime}
                                onChange={(e) => {
                                    setStartTime(e.target.value);
                                    handleTimeFilter('time_gte', e.target.value, 'gte');
                                }}
                            />
                        </div>
                        <div className="flex-1">
                            <label className="flex text-xs font-semibold text-gray-500 mb-1.5 uppercase items-center gap-1"><Calendar className="w-3 h-3"/> To Time</label>
                            <Input
                                type="datetime-local"
                                className="h-10 bg-white shadow-sm"
                                value={endTime}
                                onChange={(e) => {
                                    setEndTime(e.target.value);
                                    handleTimeFilter('time_lte', e.target.value, 'lte');
                                }}
                            />
                        </div>

                        {/* NÚT CLEAR TẤT CẢ */}
                        <div className="md:w-32 flex justify-end">
                            <button
                                onClick={handleClearFilters}
                                className="h-10 px-4 w-full flex items-center justify-center gap-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            >
                                <X className="w-4 h-4" /> Clear All
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- BẢNG DỮ LIỆU --- */}
            <div className="bg-white border border-gray-100 shadow-sm rounded-2xl overflow-hidden">
                <DataTable table={table} />
            </div>

        </div>
    )
}
export default SensorHistoryList;