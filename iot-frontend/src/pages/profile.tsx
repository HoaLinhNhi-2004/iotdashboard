import React from "react";
import { User, FileText, Smartphone, Code, PenTool } from "lucide-react";
const ProfilePage = () => {
    const links = {
        pdf: "/path-to-your-pdf-file.pdf",
        api: "https://documenter.getpostman.com/view/50583409/2sBXiqE8gy",
        sourceCode: "https://github.com/HoaLinhNhi-2004/iotdashboard.git",
        uiDesign: "https://app.visily.ai/projects/3f14bd21-a6c9-4c9d-b1b5-a715f5589a70/boards/2449736"
    };
    return (<div className="p-2 sm:p-6 w-full h-full flex justify-center items-start pt-10 sm:pt-20">
            <div className="bg-white border border-gray-100 shadow-sm rounded-3xl p-10 w-full max-w-100 flex flex-col items-center">

                <div className="relative mb-6">
                    <div className="w-24 h-24 bg-[#F97316] rounded-full flex items-center justify-center text-white">
                        <User size={48} strokeWidth={1.5}/>
                    </div>
                    <div className="absolute bottom-0 right-0 w-6 h-6 bg-[#2dd4bf] border-[3px] border-white rounded-full"></div>
                </div>

                <h2 className="text-2xl font-bold text-gray-900 mb-1">Tran Van Sy</h2>
                <p className="text-gray-500 text-sm mb-8">sytranvan116@gmail.com</p>

                <div className="w-full space-y-4">

                    
                    <a href={links.pdf} target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-center gap-3 px-4 py-3.5 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium text-gray-800 shadow-sm">
                        <FileText className="w-4 h-4 text-gray-600"/>
                        PDF Report
                    </a>

                    <a href={links.api} target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-center gap-3 px-4 py-3.5 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium text-gray-800 shadow-sm">
                        <Smartphone className="w-4 h-4 text-gray-600"/>
                        API Documentation
                    </a>

                    <a href={links.sourceCode} target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-center gap-3 px-4 py-3.5 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium text-gray-800 shadow-sm">
                        <Code className="w-4 h-4 text-gray-600"/>
                        Source Code
                    </a>

                    <a href={links.uiDesign} target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-center gap-3 px-4 py-3.5 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium text-gray-800 shadow-sm">
                        <PenTool className="w-4 h-4 text-gray-600"/>
                        UI Design
                    </a>

                </div>
            </div>
        </div>);
};
export default ProfilePage;
