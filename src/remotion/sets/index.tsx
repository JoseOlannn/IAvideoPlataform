import React from "react";
import type { InteractiveProp3DSpec, WorldSpec } from "../../types/video";
import { EduHologramStage3D, EduPhysicsLab3D, EduWorkshopStudio3D } from "./EduSets";
import { EgyptPalaceHall3D, EgyptPyramidSite3D, EgyptQuarryWorkshop3D } from "./EgyptSets";
import {
  ModularAncientRomanSet3D,
  ModularHistoricalPlazaSet3D,
  ModularScienceObservatorySet3D,
  ModularSpaceCosmosSet3D,
  ModularStoneQuarrySet3D,
} from "./GenericSets";
import { NoirArchiveRoom3D, NoirCorridor3D, NoirRainyAlley3D } from "./NoirSets";
import { ProceduralWorld3D } from "./ProceduralWorld3D";
import { InteractiveProps3D } from "./shared";
import stageColliders from "./stageColliders.json";

export const STAGE_COLLIDERS = stageColliders;
export { InteractiveProps3D };

export const WORLD_STAGE3D_BACKGROUNDS = [
  "stage3d_world_city",
  "stage3d_world_village",
  "stage3d_world_house",
  "stage3d_world_room",
  "stage3d_world_castle",
  "stage3d_world_temple",
  "stage3d_world_hospital",
  "stage3d_world_school",
  "stage3d_world_factory",
  "stage3d_world_forest",
  "stage3d_world_mountain",
  "stage3d_world_desert",
  "stage3d_world_street",
  "stage3d_world_laboratory",
  "stage3d_world_futuristic_world",
  "stage3d_world_planet",
  "stage3d_world_space_station",
  "stage3d_world_ocean",
  "stage3d_world_ruins",
  "stage3d_world_ancient_civilization",
  "stage3d_world_fantasy_realm",
];

export const NARRATIVE_STAGE3D_BACKGROUNDS = new Set<string>([
  "stage3d_egypt_pyramid_site",
  "stage3d_egypt_quarry_workshop",
  "stage3d_egypt_palace_hall",
  "stage3d_noir_rainy_alley",
  "stage3d_noir_archive_room",
  "stage3d_noir_corridor",
  "stage3d_edu_physics_lab",
  "stage3d_edu_hologram_stage",
  "stage3d_edu_workshop_studio",
  "stage3d_modular_ancient_roman",
  "stage3d_modular_space_cosmos",
  "stage3d_modular_historical_plaza",
  "stage3d_modular_science_observatory",
  "stage3d_modular_stone_quarry",
  ...WORLD_STAGE3D_BACKGROUNDS,
]);

export const DioramaSetsNarrative3D: React.FC<{
  backgroundId: string;
  t: number;
  progress: number;
  interactiveProps3d?: InteractiveProp3DSpec[];
  crowdCount?: number;
  worldSpec?: WorldSpec | null;
  children?: React.ReactNode;
}> = ({ backgroundId, t, progress, interactiveProps3d, crowdCount, worldSpec, children }) => {
  const propsNode = <InteractiveProps3D propsList={interactiveProps3d} t={t} progress={progress} />;

  if (backgroundId.startsWith("stage3d_world_")) {
    return (
      <ProceduralWorld3D
        backgroundId={backgroundId}
        worldSpec={worldSpec}
        t={t}
        crowdCount={crowdCount}
      >
        {children}
        {propsNode}
      </ProceduralWorld3D>
    );
  }

  switch (backgroundId) {
    case "stage3d_egypt_pyramid_site":
      return (
        <EgyptPyramidSite3D t={t} progress={progress} crowdCount={crowdCount}>
          {children}
          {propsNode}
        </EgyptPyramidSite3D>
      );
    case "stage3d_egypt_quarry_workshop":
      return (
        <EgyptQuarryWorkshop3D t={t}>
          {children}
          {propsNode}
        </EgyptQuarryWorkshop3D>
      );
    case "stage3d_egypt_palace_hall":
      return (
        <EgyptPalaceHall3D t={t}>
          {children}
          {propsNode}
        </EgyptPalaceHall3D>
      );
    case "stage3d_noir_rainy_alley":
      return (
        <NoirRainyAlley3D t={t} progress={progress}>
          {children}
          {propsNode}
        </NoirRainyAlley3D>
      );
    case "stage3d_noir_archive_room":
      return (
        <NoirArchiveRoom3D t={t}>
          {children}
          {propsNode}
        </NoirArchiveRoom3D>
      );
    case "stage3d_noir_corridor":
      return (
        <NoirCorridor3D t={t}>
          {children}
          {propsNode}
        </NoirCorridor3D>
      );
    case "stage3d_edu_physics_lab":
      return (
        <EduPhysicsLab3D t={t}>
          {children}
          {propsNode}
        </EduPhysicsLab3D>
      );
    case "stage3d_edu_hologram_stage":
      return (
        <EduHologramStage3D t={t}>
          {children}
          {propsNode}
        </EduHologramStage3D>
      );
    case "stage3d_modular_ancient_roman":
      return (
        <ModularAncientRomanSet3D t={t} crowdCount={crowdCount}>
          {children}
          {propsNode}
        </ModularAncientRomanSet3D>
      );
    case "stage3d_modular_space_cosmos":
      return (
        <ModularSpaceCosmosSet3D t={t}>
          {children}
          {propsNode}
        </ModularSpaceCosmosSet3D>
      );
    case "stage3d_modular_historical_plaza":
      return (
        <ModularHistoricalPlazaSet3D t={t} crowdCount={crowdCount}>
          {children}
          {propsNode}
        </ModularHistoricalPlazaSet3D>
      );
    case "stage3d_modular_science_observatory":
      return (
        <ModularScienceObservatorySet3D t={t}>
          {children}
          {propsNode}
        </ModularScienceObservatorySet3D>
      );
    case "stage3d_modular_stone_quarry":
      return (
        <ModularStoneQuarrySet3D t={t} crowdCount={crowdCount}>
          {children}
          {propsNode}
        </ModularStoneQuarrySet3D>
      );
    case "stage3d_edu_workshop_studio":
    default:
      return (
        <EduWorkshopStudio3D t={t}>
          {children}
          {propsNode}
        </EduWorkshopStudio3D>
      );
  }
};
