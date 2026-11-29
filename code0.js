gdjs.MenuCode = {};
gdjs.MenuCode.localVariables = [];
gdjs.MenuCode.idToCallbackMap = new Map();
gdjs.MenuCode.GDFloorSlabObjects1= [];
gdjs.MenuCode.GDFloorSlabObjects2= [];
gdjs.MenuCode.GDWallLongObjects1= [];
gdjs.MenuCode.GDWallLongObjects2= [];
gdjs.MenuCode.GDWallLongWObjects1= [];
gdjs.MenuCode.GDWallLongWObjects2= [];
gdjs.MenuCode.GDRackBodyObjects1= [];
gdjs.MenuCode.GDRackBodyObjects2= [];
gdjs.MenuCode.GDRackBody2Objects1= [];
gdjs.MenuCode.GDRackBody2Objects2= [];
gdjs.MenuCode.GDDevRouterObjects1= [];
gdjs.MenuCode.GDDevRouterObjects2= [];
gdjs.MenuCode.GDDevSwitchObjects1= [];
gdjs.MenuCode.GDDevSwitchObjects2= [];
gdjs.MenuCode.GDDevHubObjects1= [];
gdjs.MenuCode.GDDevHubObjects2= [];
gdjs.MenuCode.GDDevIspObjects1= [];
gdjs.MenuCode.GDDevIspObjects2= [];
gdjs.MenuCode.GDDevServerObjects1= [];
gdjs.MenuCode.GDDevServerObjects2= [];
gdjs.MenuCode.GDPcShellObjects1= [];
gdjs.MenuCode.GDPcShellObjects2= [];
gdjs.MenuCode.GDPcScreenObjects1= [];
gdjs.MenuCode.GDPcScreenObjects2= [];
gdjs.MenuCode.GDPcScreenAdminObjects1= [];
gdjs.MenuCode.GDPcScreenAdminObjects2= [];
gdjs.MenuCode.GDPcScreenLabObjects1= [];
gdjs.MenuCode.GDPcScreenLabObjects2= [];
gdjs.MenuCode.GDPcScreenTamuObjects1= [];
gdjs.MenuCode.GDPcScreenTamuObjects2= [];
gdjs.MenuCode.GDPcBaseObjects1= [];
gdjs.MenuCode.GDPcBaseObjects2= [];
gdjs.MenuCode.GDPadObjects1= [];
gdjs.MenuCode.GDPadObjects2= [];
gdjs.MenuCode.GDCellObjects1= [];
gdjs.MenuCode.GDCellObjects2= [];
gdjs.MenuCode.GDZoneObjects1= [];
gdjs.MenuCode.GDZoneObjects2= [];
gdjs.MenuCode.GDCableObjects1= [];
gdjs.MenuCode.GDCableObjects2= [];
gdjs.MenuCode.GDPacketObjects1= [];
gdjs.MenuCode.GDPacketObjects2= [];
gdjs.MenuCode.GDLedBitObjects1= [];
gdjs.MenuCode.GDLedBitObjects2= [];
gdjs.MenuCode.GDBeamObjects1= [];
gdjs.MenuCode.GDBeamObjects2= [];
gdjs.MenuCode.GDUiPanelObjects1= [];
gdjs.MenuCode.GDUiPanelObjects2= [];
gdjs.MenuCode.GDUiPanelFlatObjects1= [];
gdjs.MenuCode.GDUiPanelFlatObjects2= [];
gdjs.MenuCode.GDUiBtnObjects1= [];
gdjs.MenuCode.GDUiBtnObjects2= [];
gdjs.MenuCode.GDUiBtnGhostObjects1= [];
gdjs.MenuCode.GDUiBtnGhostObjects2= [];
gdjs.MenuCode.GDUiChipObjects1= [];
gdjs.MenuCode.GDUiChipObjects2= [];
gdjs.MenuCode.GDUiShadowObjects1= [];
gdjs.MenuCode.GDUiShadowObjects2= [];
gdjs.MenuCode.GDUiGlowObjects1= [];
gdjs.MenuCode.GDUiGlowObjects2= [];
gdjs.MenuCode.GDUiDotObjects1= [];
gdjs.MenuCode.GDUiDotObjects2= [];
gdjs.MenuCode.GDUiRingObjects1= [];
gdjs.MenuCode.GDUiRingObjects2= [];
gdjs.MenuCode.GDUiSolidObjects1= [];
gdjs.MenuCode.GDUiSolidObjects2= [];
gdjs.MenuCode.GDUiVignetteObjects1= [];
gdjs.MenuCode.GDUiVignetteObjects2= [];
gdjs.MenuCode.GDUiGradVObjects1= [];
gdjs.MenuCode.GDUiGradVObjects2= [];
gdjs.MenuCode.GDUiGradHObjects1= [];
gdjs.MenuCode.GDUiGradHObjects2= [];
gdjs.MenuCode.GDUiLogoObjects1= [];
gdjs.MenuCode.GDUiLogoObjects2= [];
gdjs.MenuCode.GDTxtHeadObjects1= [];
gdjs.MenuCode.GDTxtHeadObjects2= [];
gdjs.MenuCode.GDTxtHeadSObjects1= [];
gdjs.MenuCode.GDTxtHeadSObjects2= [];
gdjs.MenuCode.GDTxtBodyObjects1= [];
gdjs.MenuCode.GDTxtBodyObjects2= [];
gdjs.MenuCode.GDTxtBodyBObjects1= [];
gdjs.MenuCode.GDTxtBodyBObjects2= [];
gdjs.MenuCode.GDTxtMonoObjects1= [];
gdjs.MenuCode.GDTxtMonoObjects2= [];
gdjs.MenuCode.GDTxtMonoBObjects1= [];
gdjs.MenuCode.GDTxtMonoBObjects2= [];
gdjs.MenuCode.GDTxtDispObjects1= [];
gdjs.MenuCode.GDTxtDispObjects2= [];
gdjs.MenuCode.GDTxtDispMObjects1= [];
gdjs.MenuCode.GDTxtDispMObjects2= [];
gdjs.MenuCode.GDUiIconObjects1= [];
gdjs.MenuCode.GDUiIconObjects2= [];


gdjs.MenuCode.eventsList0 = function(runtimeScene) {

{


let isConditionTrue_0 = false;
isConditionTrue_0 = false;
isConditionTrue_0 = gdjs.evtTools.runtimeScene.sceneJustBegins(runtimeScene);
if (isConditionTrue_0) {
{gdjs.evtsExt__RackRoute__InitScene.func(runtimeScene, null);
}
}

}


{


let isConditionTrue_0 = false;
{
{gdjs.evtsExt__RackRoute__UpdateScene.func(runtimeScene, null);
}
}

}


};

gdjs.MenuCode.func = function(runtimeScene) {
runtimeScene.getOnceTriggers().startNewFrame();

gdjs.MenuCode.GDFloorSlabObjects1.length = 0;
gdjs.MenuCode.GDFloorSlabObjects2.length = 0;
gdjs.MenuCode.GDWallLongObjects1.length = 0;
gdjs.MenuCode.GDWallLongObjects2.length = 0;
gdjs.MenuCode.GDWallLongWObjects1.length = 0;
gdjs.MenuCode.GDWallLongWObjects2.length = 0;
gdjs.MenuCode.GDRackBodyObjects1.length = 0;
gdjs.MenuCode.GDRackBodyObjects2.length = 0;
gdjs.MenuCode.GDRackBody2Objects1.length = 0;
gdjs.MenuCode.GDRackBody2Objects2.length = 0;
gdjs.MenuCode.GDDevRouterObjects1.length = 0;
gdjs.MenuCode.GDDevRouterObjects2.length = 0;
gdjs.MenuCode.GDDevSwitchObjects1.length = 0;
gdjs.MenuCode.GDDevSwitchObjects2.length = 0;
gdjs.MenuCode.GDDevHubObjects1.length = 0;
gdjs.MenuCode.GDDevHubObjects2.length = 0;
gdjs.MenuCode.GDDevIspObjects1.length = 0;
gdjs.MenuCode.GDDevIspObjects2.length = 0;
gdjs.MenuCode.GDDevServerObjects1.length = 0;
gdjs.MenuCode.GDDevServerObjects2.length = 0;
gdjs.MenuCode.GDPcShellObjects1.length = 0;
gdjs.MenuCode.GDPcShellObjects2.length = 0;
gdjs.MenuCode.GDPcScreenObjects1.length = 0;
gdjs.MenuCode.GDPcScreenObjects2.length = 0;
gdjs.MenuCode.GDPcScreenAdminObjects1.length = 0;
gdjs.MenuCode.GDPcScreenAdminObjects2.length = 0;
gdjs.MenuCode.GDPcScreenLabObjects1.length = 0;
gdjs.MenuCode.GDPcScreenLabObjects2.length = 0;
gdjs.MenuCode.GDPcScreenTamuObjects1.length = 0;
gdjs.MenuCode.GDPcScreenTamuObjects2.length = 0;
gdjs.MenuCode.GDPcBaseObjects1.length = 0;
gdjs.MenuCode.GDPcBaseObjects2.length = 0;
gdjs.MenuCode.GDPadObjects1.length = 0;
gdjs.MenuCode.GDPadObjects2.length = 0;
gdjs.MenuCode.GDCellObjects1.length = 0;
gdjs.MenuCode.GDCellObjects2.length = 0;
gdjs.MenuCode.GDZoneObjects1.length = 0;
gdjs.MenuCode.GDZoneObjects2.length = 0;
gdjs.MenuCode.GDCableObjects1.length = 0;
gdjs.MenuCode.GDCableObjects2.length = 0;
gdjs.MenuCode.GDPacketObjects1.length = 0;
gdjs.MenuCode.GDPacketObjects2.length = 0;
gdjs.MenuCode.GDLedBitObjects1.length = 0;
gdjs.MenuCode.GDLedBitObjects2.length = 0;
gdjs.MenuCode.GDBeamObjects1.length = 0;
gdjs.MenuCode.GDBeamObjects2.length = 0;
gdjs.MenuCode.GDUiPanelObjects1.length = 0;
gdjs.MenuCode.GDUiPanelObjects2.length = 0;
gdjs.MenuCode.GDUiPanelFlatObjects1.length = 0;
gdjs.MenuCode.GDUiPanelFlatObjects2.length = 0;
gdjs.MenuCode.GDUiBtnObjects1.length = 0;
gdjs.MenuCode.GDUiBtnObjects2.length = 0;
gdjs.MenuCode.GDUiBtnGhostObjects1.length = 0;
gdjs.MenuCode.GDUiBtnGhostObjects2.length = 0;
gdjs.MenuCode.GDUiChipObjects1.length = 0;
gdjs.MenuCode.GDUiChipObjects2.length = 0;
gdjs.MenuCode.GDUiShadowObjects1.length = 0;
gdjs.MenuCode.GDUiShadowObjects2.length = 0;
gdjs.MenuCode.GDUiGlowObjects1.length = 0;
gdjs.MenuCode.GDUiGlowObjects2.length = 0;
gdjs.MenuCode.GDUiDotObjects1.length = 0;
gdjs.MenuCode.GDUiDotObjects2.length = 0;
gdjs.MenuCode.GDUiRingObjects1.length = 0;
gdjs.MenuCode.GDUiRingObjects2.length = 0;
gdjs.MenuCode.GDUiSolidObjects1.length = 0;
gdjs.MenuCode.GDUiSolidObjects2.length = 0;
gdjs.MenuCode.GDUiVignetteObjects1.length = 0;
gdjs.MenuCode.GDUiVignetteObjects2.length = 0;
gdjs.MenuCode.GDUiGradVObjects1.length = 0;
gdjs.MenuCode.GDUiGradVObjects2.length = 0;
gdjs.MenuCode.GDUiGradHObjects1.length = 0;
gdjs.MenuCode.GDUiGradHObjects2.length = 0;
gdjs.MenuCode.GDUiLogoObjects1.length = 0;
gdjs.MenuCode.GDUiLogoObjects2.length = 0;
gdjs.MenuCode.GDTxtHeadObjects1.length = 0;
gdjs.MenuCode.GDTxtHeadObjects2.length = 0;
gdjs.MenuCode.GDTxtHeadSObjects1.length = 0;
gdjs.MenuCode.GDTxtHeadSObjects2.length = 0;
gdjs.MenuCode.GDTxtBodyObjects1.length = 0;
gdjs.MenuCode.GDTxtBodyObjects2.length = 0;
gdjs.MenuCode.GDTxtBodyBObjects1.length = 0;
gdjs.MenuCode.GDTxtBodyBObjects2.length = 0;
gdjs.MenuCode.GDTxtMonoObjects1.length = 0;
gdjs.MenuCode.GDTxtMonoObjects2.length = 0;
gdjs.MenuCode.GDTxtMonoBObjects1.length = 0;
gdjs.MenuCode.GDTxtMonoBObjects2.length = 0;
gdjs.MenuCode.GDTxtDispObjects1.length = 0;
gdjs.MenuCode.GDTxtDispObjects2.length = 0;
gdjs.MenuCode.GDTxtDispMObjects1.length = 0;
gdjs.MenuCode.GDTxtDispMObjects2.length = 0;
gdjs.MenuCode.GDUiIconObjects1.length = 0;
gdjs.MenuCode.GDUiIconObjects2.length = 0;

gdjs.MenuCode.eventsList0(runtimeScene);
gdjs.MenuCode.GDFloorSlabObjects1.length = 0;
gdjs.MenuCode.GDFloorSlabObjects2.length = 0;
gdjs.MenuCode.GDWallLongObjects1.length = 0;
gdjs.MenuCode.GDWallLongObjects2.length = 0;
gdjs.MenuCode.GDWallLongWObjects1.length = 0;
gdjs.MenuCode.GDWallLongWObjects2.length = 0;
gdjs.MenuCode.GDRackBodyObjects1.length = 0;
gdjs.MenuCode.GDRackBodyObjects2.length = 0;
gdjs.MenuCode.GDRackBody2Objects1.length = 0;
gdjs.MenuCode.GDRackBody2Objects2.length = 0;
gdjs.MenuCode.GDDevRouterObjects1.length = 0;
gdjs.MenuCode.GDDevRouterObjects2.length = 0;
gdjs.MenuCode.GDDevSwitchObjects1.length = 0;
gdjs.MenuCode.GDDevSwitchObjects2.length = 0;
gdjs.MenuCode.GDDevHubObjects1.length = 0;
gdjs.MenuCode.GDDevHubObjects2.length = 0;
gdjs.MenuCode.GDDevIspObjects1.length = 0;
gdjs.MenuCode.GDDevIspObjects2.length = 0;
gdjs.MenuCode.GDDevServerObjects1.length = 0;
gdjs.MenuCode.GDDevServerObjects2.length = 0;
gdjs.MenuCode.GDPcShellObjects1.length = 0;
gdjs.MenuCode.GDPcShellObjects2.length = 0;
gdjs.MenuCode.GDPcScreenObjects1.length = 0;
gdjs.MenuCode.GDPcScreenObjects2.length = 0;
gdjs.MenuCode.GDPcScreenAdminObjects1.length = 0;
gdjs.MenuCode.GDPcScreenAdminObjects2.length = 0;
gdjs.MenuCode.GDPcScreenLabObjects1.length = 0;
gdjs.MenuCode.GDPcScreenLabObjects2.length = 0;
gdjs.MenuCode.GDPcScreenTamuObjects1.length = 0;
gdjs.MenuCode.GDPcScreenTamuObjects2.length = 0;
gdjs.MenuCode.GDPcBaseObjects1.length = 0;
gdjs.MenuCode.GDPcBaseObjects2.length = 0;
gdjs.MenuCode.GDPadObjects1.length = 0;
gdjs.MenuCode.GDPadObjects2.length = 0;
gdjs.MenuCode.GDCellObjects1.length = 0;
gdjs.MenuCode.GDCellObjects2.length = 0;
gdjs.MenuCode.GDZoneObjects1.length = 0;
gdjs.MenuCode.GDZoneObjects2.length = 0;
gdjs.MenuCode.GDCableObjects1.length = 0;
gdjs.MenuCode.GDCableObjects2.length = 0;
gdjs.MenuCode.GDPacketObjects1.length = 0;
gdjs.MenuCode.GDPacketObjects2.length = 0;
gdjs.MenuCode.GDLedBitObjects1.length = 0;
gdjs.MenuCode.GDLedBitObjects2.length = 0;
gdjs.MenuCode.GDBeamObjects1.length = 0;
gdjs.MenuCode.GDBeamObjects2.length = 0;
gdjs.MenuCode.GDUiPanelObjects1.length = 0;
gdjs.MenuCode.GDUiPanelObjects2.length = 0;
gdjs.MenuCode.GDUiPanelFlatObjects1.length = 0;
gdjs.MenuCode.GDUiPanelFlatObjects2.length = 0;
gdjs.MenuCode.GDUiBtnObjects1.length = 0;
gdjs.MenuCode.GDUiBtnObjects2.length = 0;
gdjs.MenuCode.GDUiBtnGhostObjects1.length = 0;
gdjs.MenuCode.GDUiBtnGhostObjects2.length = 0;
gdjs.MenuCode.GDUiChipObjects1.length = 0;
gdjs.MenuCode.GDUiChipObjects2.length = 0;
gdjs.MenuCode.GDUiShadowObjects1.length = 0;
gdjs.MenuCode.GDUiShadowObjects2.length = 0;
gdjs.MenuCode.GDUiGlowObjects1.length = 0;
gdjs.MenuCode.GDUiGlowObjects2.length = 0;
gdjs.MenuCode.GDUiDotObjects1.length = 0;
gdjs.MenuCode.GDUiDotObjects2.length = 0;
gdjs.MenuCode.GDUiRingObjects1.length = 0;
gdjs.MenuCode.GDUiRingObjects2.length = 0;
gdjs.MenuCode.GDUiSolidObjects1.length = 0;
gdjs.MenuCode.GDUiSolidObjects2.length = 0;
gdjs.MenuCode.GDUiVignetteObjects1.length = 0;
gdjs.MenuCode.GDUiVignetteObjects2.length = 0;
gdjs.MenuCode.GDUiGradVObjects1.length = 0;
gdjs.MenuCode.GDUiGradVObjects2.length = 0;
gdjs.MenuCode.GDUiGradHObjects1.length = 0;
gdjs.MenuCode.GDUiGradHObjects2.length = 0;
gdjs.MenuCode.GDUiLogoObjects1.length = 0;
gdjs.MenuCode.GDUiLogoObjects2.length = 0;
gdjs.MenuCode.GDTxtHeadObjects1.length = 0;
gdjs.MenuCode.GDTxtHeadObjects2.length = 0;
gdjs.MenuCode.GDTxtHeadSObjects1.length = 0;
gdjs.MenuCode.GDTxtHeadSObjects2.length = 0;
gdjs.MenuCode.GDTxtBodyObjects1.length = 0;
gdjs.MenuCode.GDTxtBodyObjects2.length = 0;
gdjs.MenuCode.GDTxtBodyBObjects1.length = 0;
gdjs.MenuCode.GDTxtBodyBObjects2.length = 0;
gdjs.MenuCode.GDTxtMonoObjects1.length = 0;
gdjs.MenuCode.GDTxtMonoObjects2.length = 0;
gdjs.MenuCode.GDTxtMonoBObjects1.length = 0;
gdjs.MenuCode.GDTxtMonoBObjects2.length = 0;
gdjs.MenuCode.GDTxtDispObjects1.length = 0;
gdjs.MenuCode.GDTxtDispObjects2.length = 0;
gdjs.MenuCode.GDTxtDispMObjects1.length = 0;
gdjs.MenuCode.GDTxtDispMObjects2.length = 0;
gdjs.MenuCode.GDUiIconObjects1.length = 0;
gdjs.MenuCode.GDUiIconObjects2.length = 0;


return;

}

gdjs['MenuCode'] = gdjs.MenuCode;
