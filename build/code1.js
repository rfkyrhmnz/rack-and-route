gdjs.GameCode = {};
gdjs.GameCode.localVariables = [];
gdjs.GameCode.idToCallbackMap = new Map();
gdjs.GameCode.GDFloorSlabObjects1= [];
gdjs.GameCode.GDFloorSlabObjects2= [];
gdjs.GameCode.GDWallLongObjects1= [];
gdjs.GameCode.GDWallLongObjects2= [];
gdjs.GameCode.GDWallLongWObjects1= [];
gdjs.GameCode.GDWallLongWObjects2= [];
gdjs.GameCode.GDRackBodyObjects1= [];
gdjs.GameCode.GDRackBodyObjects2= [];
gdjs.GameCode.GDRackBody2Objects1= [];
gdjs.GameCode.GDRackBody2Objects2= [];
gdjs.GameCode.GDDevRouterObjects1= [];
gdjs.GameCode.GDDevRouterObjects2= [];
gdjs.GameCode.GDDevSwitchObjects1= [];
gdjs.GameCode.GDDevSwitchObjects2= [];
gdjs.GameCode.GDDevHubObjects1= [];
gdjs.GameCode.GDDevHubObjects2= [];
gdjs.GameCode.GDDevIspObjects1= [];
gdjs.GameCode.GDDevIspObjects2= [];
gdjs.GameCode.GDDevServerObjects1= [];
gdjs.GameCode.GDDevServerObjects2= [];
gdjs.GameCode.GDPcShellObjects1= [];
gdjs.GameCode.GDPcShellObjects2= [];
gdjs.GameCode.GDPcScreenObjects1= [];
gdjs.GameCode.GDPcScreenObjects2= [];
gdjs.GameCode.GDPcScreenAdminObjects1= [];
gdjs.GameCode.GDPcScreenAdminObjects2= [];
gdjs.GameCode.GDPcScreenLabObjects1= [];
gdjs.GameCode.GDPcScreenLabObjects2= [];
gdjs.GameCode.GDPcScreenTamuObjects1= [];
gdjs.GameCode.GDPcScreenTamuObjects2= [];
gdjs.GameCode.GDPcBaseObjects1= [];
gdjs.GameCode.GDPcBaseObjects2= [];
gdjs.GameCode.GDPadObjects1= [];
gdjs.GameCode.GDPadObjects2= [];
gdjs.GameCode.GDCellObjects1= [];
gdjs.GameCode.GDCellObjects2= [];
gdjs.GameCode.GDZoneObjects1= [];
gdjs.GameCode.GDZoneObjects2= [];
gdjs.GameCode.GDCableObjects1= [];
gdjs.GameCode.GDCableObjects2= [];
gdjs.GameCode.GDPacketObjects1= [];
gdjs.GameCode.GDPacketObjects2= [];
gdjs.GameCode.GDLedBitObjects1= [];
gdjs.GameCode.GDLedBitObjects2= [];
gdjs.GameCode.GDBeamObjects1= [];
gdjs.GameCode.GDBeamObjects2= [];
gdjs.GameCode.GDUiPanelObjects1= [];
gdjs.GameCode.GDUiPanelObjects2= [];
gdjs.GameCode.GDUiPanelFlatObjects1= [];
gdjs.GameCode.GDUiPanelFlatObjects2= [];
gdjs.GameCode.GDUiBtnObjects1= [];
gdjs.GameCode.GDUiBtnObjects2= [];
gdjs.GameCode.GDUiBtnGhostObjects1= [];
gdjs.GameCode.GDUiBtnGhostObjects2= [];
gdjs.GameCode.GDUiChipObjects1= [];
gdjs.GameCode.GDUiChipObjects2= [];
gdjs.GameCode.GDUiShadowObjects1= [];
gdjs.GameCode.GDUiShadowObjects2= [];
gdjs.GameCode.GDUiGlowObjects1= [];
gdjs.GameCode.GDUiGlowObjects2= [];
gdjs.GameCode.GDUiDotObjects1= [];
gdjs.GameCode.GDUiDotObjects2= [];
gdjs.GameCode.GDUiRingObjects1= [];
gdjs.GameCode.GDUiRingObjects2= [];
gdjs.GameCode.GDUiSolidObjects1= [];
gdjs.GameCode.GDUiSolidObjects2= [];
gdjs.GameCode.GDUiVignetteObjects1= [];
gdjs.GameCode.GDUiVignetteObjects2= [];
gdjs.GameCode.GDUiGradVObjects1= [];
gdjs.GameCode.GDUiGradVObjects2= [];
gdjs.GameCode.GDUiGradHObjects1= [];
gdjs.GameCode.GDUiGradHObjects2= [];
gdjs.GameCode.GDUiLogoObjects1= [];
gdjs.GameCode.GDUiLogoObjects2= [];
gdjs.GameCode.GDTxtHeadObjects1= [];
gdjs.GameCode.GDTxtHeadObjects2= [];
gdjs.GameCode.GDTxtHeadSObjects1= [];
gdjs.GameCode.GDTxtHeadSObjects2= [];
gdjs.GameCode.GDTxtBodyObjects1= [];
gdjs.GameCode.GDTxtBodyObjects2= [];
gdjs.GameCode.GDTxtBodyBObjects1= [];
gdjs.GameCode.GDTxtBodyBObjects2= [];
gdjs.GameCode.GDTxtMonoObjects1= [];
gdjs.GameCode.GDTxtMonoObjects2= [];
gdjs.GameCode.GDTxtMonoBObjects1= [];
gdjs.GameCode.GDTxtMonoBObjects2= [];
gdjs.GameCode.GDTxtDispObjects1= [];
gdjs.GameCode.GDTxtDispObjects2= [];
gdjs.GameCode.GDTxtDispMObjects1= [];
gdjs.GameCode.GDTxtDispMObjects2= [];
gdjs.GameCode.GDUiIconObjects1= [];
gdjs.GameCode.GDUiIconObjects2= [];


gdjs.GameCode.eventsList0 = function(runtimeScene) {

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

gdjs.GameCode.func = function(runtimeScene) {
runtimeScene.getOnceTriggers().startNewFrame();

gdjs.GameCode.GDFloorSlabObjects1.length = 0;
gdjs.GameCode.GDFloorSlabObjects2.length = 0;
gdjs.GameCode.GDWallLongObjects1.length = 0;
gdjs.GameCode.GDWallLongObjects2.length = 0;
gdjs.GameCode.GDWallLongWObjects1.length = 0;
gdjs.GameCode.GDWallLongWObjects2.length = 0;
gdjs.GameCode.GDRackBodyObjects1.length = 0;
gdjs.GameCode.GDRackBodyObjects2.length = 0;
gdjs.GameCode.GDRackBody2Objects1.length = 0;
gdjs.GameCode.GDRackBody2Objects2.length = 0;
gdjs.GameCode.GDDevRouterObjects1.length = 0;
gdjs.GameCode.GDDevRouterObjects2.length = 0;
gdjs.GameCode.GDDevSwitchObjects1.length = 0;
gdjs.GameCode.GDDevSwitchObjects2.length = 0;
gdjs.GameCode.GDDevHubObjects1.length = 0;
gdjs.GameCode.GDDevHubObjects2.length = 0;
gdjs.GameCode.GDDevIspObjects1.length = 0;
gdjs.GameCode.GDDevIspObjects2.length = 0;
gdjs.GameCode.GDDevServerObjects1.length = 0;
gdjs.GameCode.GDDevServerObjects2.length = 0;
gdjs.GameCode.GDPcShellObjects1.length = 0;
gdjs.GameCode.GDPcShellObjects2.length = 0;
gdjs.GameCode.GDPcScreenObjects1.length = 0;
gdjs.GameCode.GDPcScreenObjects2.length = 0;
gdjs.GameCode.GDPcScreenAdminObjects1.length = 0;
gdjs.GameCode.GDPcScreenAdminObjects2.length = 0;
gdjs.GameCode.GDPcScreenLabObjects1.length = 0;
gdjs.GameCode.GDPcScreenLabObjects2.length = 0;
gdjs.GameCode.GDPcScreenTamuObjects1.length = 0;
gdjs.GameCode.GDPcScreenTamuObjects2.length = 0;
gdjs.GameCode.GDPcBaseObjects1.length = 0;
gdjs.GameCode.GDPcBaseObjects2.length = 0;
gdjs.GameCode.GDPadObjects1.length = 0;
gdjs.GameCode.GDPadObjects2.length = 0;
gdjs.GameCode.GDCellObjects1.length = 0;
gdjs.GameCode.GDCellObjects2.length = 0;
gdjs.GameCode.GDZoneObjects1.length = 0;
gdjs.GameCode.GDZoneObjects2.length = 0;
gdjs.GameCode.GDCableObjects1.length = 0;
gdjs.GameCode.GDCableObjects2.length = 0;
gdjs.GameCode.GDPacketObjects1.length = 0;
gdjs.GameCode.GDPacketObjects2.length = 0;
gdjs.GameCode.GDLedBitObjects1.length = 0;
gdjs.GameCode.GDLedBitObjects2.length = 0;
gdjs.GameCode.GDBeamObjects1.length = 0;
gdjs.GameCode.GDBeamObjects2.length = 0;
gdjs.GameCode.GDUiPanelObjects1.length = 0;
gdjs.GameCode.GDUiPanelObjects2.length = 0;
gdjs.GameCode.GDUiPanelFlatObjects1.length = 0;
gdjs.GameCode.GDUiPanelFlatObjects2.length = 0;
gdjs.GameCode.GDUiBtnObjects1.length = 0;
gdjs.GameCode.GDUiBtnObjects2.length = 0;
gdjs.GameCode.GDUiBtnGhostObjects1.length = 0;
gdjs.GameCode.GDUiBtnGhostObjects2.length = 0;
gdjs.GameCode.GDUiChipObjects1.length = 0;
gdjs.GameCode.GDUiChipObjects2.length = 0;
gdjs.GameCode.GDUiShadowObjects1.length = 0;
gdjs.GameCode.GDUiShadowObjects2.length = 0;
gdjs.GameCode.GDUiGlowObjects1.length = 0;
gdjs.GameCode.GDUiGlowObjects2.length = 0;
gdjs.GameCode.GDUiDotObjects1.length = 0;
gdjs.GameCode.GDUiDotObjects2.length = 0;
gdjs.GameCode.GDUiRingObjects1.length = 0;
gdjs.GameCode.GDUiRingObjects2.length = 0;
gdjs.GameCode.GDUiSolidObjects1.length = 0;
gdjs.GameCode.GDUiSolidObjects2.length = 0;
gdjs.GameCode.GDUiVignetteObjects1.length = 0;
gdjs.GameCode.GDUiVignetteObjects2.length = 0;
gdjs.GameCode.GDUiGradVObjects1.length = 0;
gdjs.GameCode.GDUiGradVObjects2.length = 0;
gdjs.GameCode.GDUiGradHObjects1.length = 0;
gdjs.GameCode.GDUiGradHObjects2.length = 0;
gdjs.GameCode.GDUiLogoObjects1.length = 0;
gdjs.GameCode.GDUiLogoObjects2.length = 0;
gdjs.GameCode.GDTxtHeadObjects1.length = 0;
gdjs.GameCode.GDTxtHeadObjects2.length = 0;
gdjs.GameCode.GDTxtHeadSObjects1.length = 0;
gdjs.GameCode.GDTxtHeadSObjects2.length = 0;
gdjs.GameCode.GDTxtBodyObjects1.length = 0;
gdjs.GameCode.GDTxtBodyObjects2.length = 0;
gdjs.GameCode.GDTxtBodyBObjects1.length = 0;
gdjs.GameCode.GDTxtBodyBObjects2.length = 0;
gdjs.GameCode.GDTxtMonoObjects1.length = 0;
gdjs.GameCode.GDTxtMonoObjects2.length = 0;
gdjs.GameCode.GDTxtMonoBObjects1.length = 0;
gdjs.GameCode.GDTxtMonoBObjects2.length = 0;
gdjs.GameCode.GDTxtDispObjects1.length = 0;
gdjs.GameCode.GDTxtDispObjects2.length = 0;
gdjs.GameCode.GDTxtDispMObjects1.length = 0;
gdjs.GameCode.GDTxtDispMObjects2.length = 0;
gdjs.GameCode.GDUiIconObjects1.length = 0;
gdjs.GameCode.GDUiIconObjects2.length = 0;

gdjs.GameCode.eventsList0(runtimeScene);
gdjs.GameCode.GDFloorSlabObjects1.length = 0;
gdjs.GameCode.GDFloorSlabObjects2.length = 0;
gdjs.GameCode.GDWallLongObjects1.length = 0;
gdjs.GameCode.GDWallLongObjects2.length = 0;
gdjs.GameCode.GDWallLongWObjects1.length = 0;
gdjs.GameCode.GDWallLongWObjects2.length = 0;
gdjs.GameCode.GDRackBodyObjects1.length = 0;
gdjs.GameCode.GDRackBodyObjects2.length = 0;
gdjs.GameCode.GDRackBody2Objects1.length = 0;
gdjs.GameCode.GDRackBody2Objects2.length = 0;
gdjs.GameCode.GDDevRouterObjects1.length = 0;
gdjs.GameCode.GDDevRouterObjects2.length = 0;
gdjs.GameCode.GDDevSwitchObjects1.length = 0;
gdjs.GameCode.GDDevSwitchObjects2.length = 0;
gdjs.GameCode.GDDevHubObjects1.length = 0;
gdjs.GameCode.GDDevHubObjects2.length = 0;
gdjs.GameCode.GDDevIspObjects1.length = 0;
gdjs.GameCode.GDDevIspObjects2.length = 0;
gdjs.GameCode.GDDevServerObjects1.length = 0;
gdjs.GameCode.GDDevServerObjects2.length = 0;
gdjs.GameCode.GDPcShellObjects1.length = 0;
gdjs.GameCode.GDPcShellObjects2.length = 0;
gdjs.GameCode.GDPcScreenObjects1.length = 0;
gdjs.GameCode.GDPcScreenObjects2.length = 0;
gdjs.GameCode.GDPcScreenAdminObjects1.length = 0;
gdjs.GameCode.GDPcScreenAdminObjects2.length = 0;
gdjs.GameCode.GDPcScreenLabObjects1.length = 0;
gdjs.GameCode.GDPcScreenLabObjects2.length = 0;
gdjs.GameCode.GDPcScreenTamuObjects1.length = 0;
gdjs.GameCode.GDPcScreenTamuObjects2.length = 0;
gdjs.GameCode.GDPcBaseObjects1.length = 0;
gdjs.GameCode.GDPcBaseObjects2.length = 0;
gdjs.GameCode.GDPadObjects1.length = 0;
gdjs.GameCode.GDPadObjects2.length = 0;
gdjs.GameCode.GDCellObjects1.length = 0;
gdjs.GameCode.GDCellObjects2.length = 0;
gdjs.GameCode.GDZoneObjects1.length = 0;
gdjs.GameCode.GDZoneObjects2.length = 0;
gdjs.GameCode.GDCableObjects1.length = 0;
gdjs.GameCode.GDCableObjects2.length = 0;
gdjs.GameCode.GDPacketObjects1.length = 0;
gdjs.GameCode.GDPacketObjects2.length = 0;
gdjs.GameCode.GDLedBitObjects1.length = 0;
gdjs.GameCode.GDLedBitObjects2.length = 0;
gdjs.GameCode.GDBeamObjects1.length = 0;
gdjs.GameCode.GDBeamObjects2.length = 0;
gdjs.GameCode.GDUiPanelObjects1.length = 0;
gdjs.GameCode.GDUiPanelObjects2.length = 0;
gdjs.GameCode.GDUiPanelFlatObjects1.length = 0;
gdjs.GameCode.GDUiPanelFlatObjects2.length = 0;
gdjs.GameCode.GDUiBtnObjects1.length = 0;
gdjs.GameCode.GDUiBtnObjects2.length = 0;
gdjs.GameCode.GDUiBtnGhostObjects1.length = 0;
gdjs.GameCode.GDUiBtnGhostObjects2.length = 0;
gdjs.GameCode.GDUiChipObjects1.length = 0;
gdjs.GameCode.GDUiChipObjects2.length = 0;
gdjs.GameCode.GDUiShadowObjects1.length = 0;
gdjs.GameCode.GDUiShadowObjects2.length = 0;
gdjs.GameCode.GDUiGlowObjects1.length = 0;
gdjs.GameCode.GDUiGlowObjects2.length = 0;
gdjs.GameCode.GDUiDotObjects1.length = 0;
gdjs.GameCode.GDUiDotObjects2.length = 0;
gdjs.GameCode.GDUiRingObjects1.length = 0;
gdjs.GameCode.GDUiRingObjects2.length = 0;
gdjs.GameCode.GDUiSolidObjects1.length = 0;
gdjs.GameCode.GDUiSolidObjects2.length = 0;
gdjs.GameCode.GDUiVignetteObjects1.length = 0;
gdjs.GameCode.GDUiVignetteObjects2.length = 0;
gdjs.GameCode.GDUiGradVObjects1.length = 0;
gdjs.GameCode.GDUiGradVObjects2.length = 0;
gdjs.GameCode.GDUiGradHObjects1.length = 0;
gdjs.GameCode.GDUiGradHObjects2.length = 0;
gdjs.GameCode.GDUiLogoObjects1.length = 0;
gdjs.GameCode.GDUiLogoObjects2.length = 0;
gdjs.GameCode.GDTxtHeadObjects1.length = 0;
gdjs.GameCode.GDTxtHeadObjects2.length = 0;
gdjs.GameCode.GDTxtHeadSObjects1.length = 0;
gdjs.GameCode.GDTxtHeadSObjects2.length = 0;
gdjs.GameCode.GDTxtBodyObjects1.length = 0;
gdjs.GameCode.GDTxtBodyObjects2.length = 0;
gdjs.GameCode.GDTxtBodyBObjects1.length = 0;
gdjs.GameCode.GDTxtBodyBObjects2.length = 0;
gdjs.GameCode.GDTxtMonoObjects1.length = 0;
gdjs.GameCode.GDTxtMonoObjects2.length = 0;
gdjs.GameCode.GDTxtMonoBObjects1.length = 0;
gdjs.GameCode.GDTxtMonoBObjects2.length = 0;
gdjs.GameCode.GDTxtDispObjects1.length = 0;
gdjs.GameCode.GDTxtDispObjects2.length = 0;
gdjs.GameCode.GDTxtDispMObjects1.length = 0;
gdjs.GameCode.GDTxtDispMObjects2.length = 0;
gdjs.GameCode.GDUiIconObjects1.length = 0;
gdjs.GameCode.GDUiIconObjects2.length = 0;


return;

}

gdjs['GameCode'] = gdjs.GameCode;
