import React, { useMemo, useState, useEffect } from 'react';
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DataTable } from "@/components/refine-ui/data-table/data-table.tsx";
import { useTable } from "@refinedev/react-table";
import { ColumnDef } from "@tanstack/react-table";
import { Search, Filter, X, ChevronDown, ChevronUp, Eye } from "lucide-react";
import { formatTime } from "@/utils/format";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useInvalidate } from "@refinedev/core";
export interface ActionRecord {
    id: string;
    deviceName: string;
    actionType: string;
    time: string;
    status: string;
}
const ActionHistoryList = () => {
    const socket = useWebSocket();
    const invalidate = useInvalidate();
    const [searchQuery, setSearchQuery] = useState("");
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [timeQuery, setTimeQuery] = useState("");
    const table = useTable<ActionRecord>({
        refineCoreProps: {
            resource: 'actions',
            pagination: { pageSize: 5, mode: 'server' },
            filters: { mode: 'server', initial: [] },
            sorters: { mode: 'server', initial: [] },
        },
        columns: useMemo<ColumnDef<ActionRecord>[]>(() => [
            { id: 'id', accessorKey: 'id', header: () => <span className="font-semibold">ID</span>, cell: ({ getValue }) => <span className="text-gray-700">{getValue<string>()}</span>, enableSorting: false },
            { id: 'deviceName', accessorKey: 'deviceName', header: () => <span className="font-semibold">Device Name</span>, cell: ({ getValue }) => <span className="text-gray-700">{getValue<string>()}</span>, enableSorting: true },
            { id: 'actionType', accessorKey: 'actionType', header: () => <span className="font-semibold">Action Type</span>, cell: ({ getValue }) => {
                    const type = getValue<string>();
                    return <span className={`font-bold ${type === 'On' ? 'text-[#E93B5B]' : 'text-gray-800'}`}>{type}</span>;
                }, enableSorting: true
            },
            { id: 'time', accessorKey: 'time', header: () => <span className="font-semibold">Time</span>, cell: ({ getValue }) => <span className="text-gray-700">{formatTime(getValue<string>())}</span>, enableSorting: true },
            { id: 'status', accessorKey: 'status', header: () => <span className="font-semibold">Status</span>, cell: ({ getValue }) => {
                    const status = getValue<string>();
                    if (status === 'Failed')
                        return <span className="px-3 py-1 bg-red-500 text-white text-xs font-semibold rounded-full">{status}</span>;
                    if (status === 'Waiting')
                        return <span className="px-3 py-1 bg-yellow-400 text-white text-xs font-semibold rounded-full">{status}</span>;
                    if (status === 'Success')
                        return <span className="px-3 py-1 bg-green-500 text-white text-xs font-semibold rounded-full">{status}</span>;
                    return <span className="text-gray-900 font-bold text-sm">{status}</span>;
                }, enableSorting: true
            },
            { id: 'action', header: () => <span className="font-semibold">Action</span>, cell: () => <button className="text-gray-500 hover:text-gray-800 transition-colors"><Eye className="w-5 h-5"/></button>, enableSorting: false }
        ], []),
    });
    const { setFilters } = table.refineCore;
    useEffect(() => {
        if (!socket)
            return;
        const handleRefreshTable = () => {
            invalidate({
                resource: "actions",
                invalidates: ["list"],
            });
        };
        socket.on('new_action_data', handleRefreshTable);
        return () => {
            socket.off('new_action_data', handleRefreshTable);
        };
    }, [socket, invalidate]);
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            setFilters([{ field: "q", operator: "eq", value: searchQuery ? searchQuery : undefined }], "merge");
        }, 500);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, setFilters]);
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            setFilters([{ field: "time", operator: "eq", value: timeQuery ? timeQuery.trim() : undefined }], "merge");
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [timeQuery, setFilters]);
    const handleAdvancedFilter = (field: string, value: string) => {
        setFilters([{ field: field, operator: "eq", value: value === "all" ? undefined : value }], "merge");
    };
    const handleClearFilters = () => {
        setSearchQuery("");
        setTimeQuery("");
        setFilters([], "replace");
    };
    return (<div className="p-2 sm:p-6 w-full max-w-7xl mx-auto">
            <h1 className="text-3xl font-bold text-gray-900 mb-8 mt-2">Action History</h1>

            <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"/>
                    <Input type="text" placeholder="Search actions..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10 h-10 shadow-sm"/>
                </div>

                <button onClick={() => setShowAdvanced(!showAdvanced)} className={`flex items-center gap-2 px-4 py-2 border rounded-md text-sm font-medium transition-colors shadow-sm ${showAdvanced ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}`}>
                    <Filter className="w-4 h-4"/>
                    Advanced Filters
                    {showAdvanced ? <ChevronUp className="w-4 h-4"/> : <ChevronDown className="w-4 h-4"/>}
                </button>
            </div>

            {showAdvanced && (<div className="p-4 mb-6 bg-gray-50 border border-gray-200 rounded-xl flex flex-col gap-4 animate-in slide-in-from-top-2 fade-in">
                    <div className="flex-1">
                        <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase">Time</label>
                        <Input type="text" placeholder="Paste time, vd: 08:22:13 - 05/04/2026" value={timeQuery} onChange={(e) => setTimeQuery(e.target.value)} className="h-10 bg-white shadow-sm"/>
                    </div>

                    <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1">
                        <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase">Device</label>
                        <Select onValueChange={(val) => handleAdvancedFilter("deviceName", val)}>
                            <SelectTrigger className="h-10 bg-white shadow-sm"><SelectValue placeholder="All Devices"/></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Devices</SelectItem>
                                <SelectItem value="Smart Fan">Smart Fan</SelectItem>
                                <SelectItem value="LED Light">LED Light</SelectItem>
                                <SelectItem value="Water Pump">Water Pump</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex-1">
                        <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase">Action Type</label>
                        <Select onValueChange={(val) => handleAdvancedFilter("actionType", val)}>
                            <SelectTrigger className="h-10 bg-white shadow-sm"><SelectValue placeholder="All Actions"/></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Actions</SelectItem>
                                <SelectItem value="On">Turn On</SelectItem>
                                <SelectItem value="Off">Turn Off</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex-1">
                        <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase">Status</label>
                        <Select onValueChange={(val) => handleAdvancedFilter("status", val)}>
                            <SelectTrigger className="h-10 bg-white shadow-sm"><SelectValue placeholder="All Status"/></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="Success">Success</SelectItem>
                                <SelectItem value="Waiting">Waiting</SelectItem>
                                <SelectItem value="Failed">Failed</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex items-end">
                        <button onClick={handleClearFilters} className="h-10 px-4 flex items-center gap-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-md transition-colors">
                            <X className="w-4 h-4"/> Clear
                        </button>
                    </div>
                    </div>
                </div>)}

            <div className="bg-white border border-gray-100 shadow-sm rounded-2xl overflow-hidden">
                <DataTable table={table}/>
            </div>

        </div>);
};
export default ActionHistoryList;
