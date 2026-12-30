import React from "react";
import {
  AbsoluteFill,
  Audio,
  interpolate,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { MainVideoProps, SceneRecord, WordTimestamp } from "../types/video";
import { AnimatedCaptions } from "./components/AnimatedCaptions";
import {
  CinematicTransitionOverlay,
  getTransitionContainerStyle,
} from "./components/CinematicTransitionOverlay";
import { ColorGradeLayer } from "./components/ColorGradeLayer";
import { ComicPanelLayer } from "./components/ComicPanelLayer";
import { InteractiveWorldLayer } from "./components/InteractiveWorldLayer";
import { KineticStageOverlay } from "./components/KineticStageOverlay";
import { PodcastVisualizer } from "./components/PodcastVisualizer";
import { getVisualStyleFilter, VisualStyleLayer } from "./components/VisualStyleLayer";
import { MotionGraphicOverlay } from "./components/MotionGraphicOverlay";
import { MotionGraphics } from "./components/MotionGraphics";
import { ProceduralAssetsLayer } from "./components/ProceduralAssetsLayer";
import { ProceduralEffects } from "./components/ProceduralEffects";
import { PropsLibrary } from "./components/PropsLibrary";
import { SceneEnvironment } from "./components/SceneEnvironment";
import { SpeechBubble } from "./components/SpeechBubble";
import { StickCharacter } from "./components/StickCharacter";
import { StoryWidgets } from "./components/StoryWidgets";
import { TopBanner } from "./components/TopBanner";
import { isStage3DBackground } from "./three/DioramaSets3D";
import { Stage3D } from "./three/Stage3D";
import { IllustratedCinema25D, type IllustratedSceneSpec } from "./IllustratedCinema25D";
import { Illustrated25DPack } from "./stylePacks/Illustrated25DPack";
import { ProgressiveScene3D } from "./three/ProgressiveScene3D";
import { ProgressiveHudOverlay } from "./components/ProgressiveHudOverlay";
import {
  CinematicPostGradeOverlay,
  getCinematicFilterCss,
} from "./cinematic/CinematicPostGradeOverlay";
import { resolveCinematicProfile } from "../lib/cinematic/cinematicProfileResolver.mjs";
import type { Card25DSceneContract, CinematicProfileSpec, ProgressiveTransformationSpec } from "../types/video";
import { computeCharacterRigPose } from "../lib/animation/ikRig.mjs";
import { evaluateSceneInteractions } from "../lib/animation/interactions.mjs";
import {
  computeBannerContinuityFlags,
  isZeroGhostTransition,
} from "../lib/video/bannerContinuity.mjs";
import { getLayoutMetrics } from "./formats";

const CROSSFADE_FRAMES = 8;

function resolveMediaUrl(url: string | null): string | null {
  if (!url || !url.trim()) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  return staticFile(url.replace(/^\/+/, ""));
}

type SceneLayerProps = {
  scene: SceneRecord;
  isFirst: boolean;
  sceneDurationFrames: number;
  totalDurationFrames: number;
  captions: WordTimestamp[];
  bannerContinuesFromPrev?: boolean;
  bannerContinuesToNext?: boolean;
};

const SceneLayer: React.FC<SceneLayerProps> = ({
  scene,
  isFirst,
  sceneDurationFrames,
  totalDurationFrames,
  captions,
  bannerContinuesFromPrev = false,
  bannerContinuesToNext = false,
}) => {
  const localFrame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const metrics = getLayoutMetrics(width, height);
  const globalMs = scene.start_ms + (localFrame / fps) * 1000;

  const transition = scene.transition ?? "hard_cut";
  const isHardCut = isZeroGhostTransition(transition) || isFirst;
  const isFlashWhite = transition === "flash_white" && !isFirst;
  const v8TransitionStyle = getTransitionContainerStyle(transition, isFirst, localFrame, width);

  const t = isHardCut
    ? 1
    : interpolate(localFrame, [0, CROSSFADE_FRAMES], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

  const flashOpacity = isFlashWhite
    ? interpolate(localFrame, [0, 2, 7], [0.95, 0.72, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  const layerTransform =
    transition === "slide_left" && !isFirst
      ? `translateX(${(1 - t) * width * 0.25}px)`
      : transition === "zoom_in" && !isFirst
        ? `scale(${1.1 - t * 0.1})`
        : undefined;

  // Motion blur condicional solo durante los primeros 4 frames de transiciones rápidas
  const transitionBlurPx =
    !isFirst && (transition === "slide_left" || transition === "zoom_in") && localFrame < 4
      ? (1 - localFrame / 4) * 5
      : 0;

  const activeWordObj =
    captions.length > 0
      ? captions.find((w) => globalMs >= w.startMs - 20 && globalMs <= w.endMs + 40) ?? null
      : null;
  const isAnyWordActive = captions.length > 0 ? Boolean(activeWordObj) : true;
  const activeWordProgress = activeWordObj
    ? Math.max(
        0,
        Math.min(
          1,
          (globalMs - activeWordObj.startMs) /
            Math.max(1, activeWordObj.endMs - activeWordObj.startMs)
        )
      )
    : 0.5;
  const dialogueContext =
    captions.length > 0
      ? captions
          .filter((w) => w.startMs >= scene.start_ms - 500 && w.endMs <= scene.end_ms + 500)
          .map((w) => w.word)
          .join(" ")
      : "";

  const characters = Array.isArray(scene.characters_json)
    ? scene.characters_json
    : [];
  const hasExplicitSpeaker = characters.some((c) => c.speaking === true);
  const bubbleAnchor =
    characters.find((c) => c.speaking === true) ?? characters[0];

  // Pre-computar cinemática de personajes e interacciones/física 5.0
  const charStatesMap: Record<string, Record<string, unknown>> = {};
  for (let ci = 0; ci < characters.length; ci += 1) {
    const ch = characters[ci];
    const rig = computeCharacterRigPose({
      character: ch,
      sceneFrame: localFrame,
      sceneDurationFrames,
      fps,
      canvasW: width,
      canvasH: height,
      isSpeaking:
        isAnyWordActive &&
        (ch.speaking === true || (!hasExplicitSpeaker && ci === 0)),
      scaleMultiplier: metrics.characterScaleMultiplier,
    });
    charStatesMap[ch.id] = { ...rig, flipX: ch.flipX };
  }

  const interactionState = evaluateSceneInteractions({
    scene,
    sceneFrame: localFrame,
    sceneDurationFrames,
    fps,
    canvasW: width,
    canvasH: height,
    characterStates: charStatesMap,
  });

  // Determinar sujeto principal para tracking shot automático
  let subjectPos: { x: number; y: number } | null = null;
  if (scene.camera_target_id) {
    const objTarget = interactionState.objectsState[scene.camera_target_id];
    const charTarget = charStatesMap[scene.camera_target_id];
    if (objTarget) {
      subjectPos = { x: objTarget.x, y: objTarget.y };
    } else if (charTarget) {
      subjectPos = {
        x: Number(charTarget.worldX),
        y: Number(charTarget.worldY) - 220,
      };
    }
  } else if (bubbleAnchor && charStatesMap[bubbleAnchor.id]) {
    subjectPos = {
      x: Number(charStatesMap[bubbleAnchor.id].worldX),
      y: Number(charStatesMap[bubbleAnchor.id].worldY) - 220,
    };
  }

  if (scene.render_lane === "motion_3d_studio") {
    return (
      <AbsoluteFill style={{ overflow: "hidden", pointerEvents: "none" }}>
        <TopBanner
          text={scene.banner_text}
          sceneFrame={localFrame}
          sceneDurationFrames={sceneDurationFrames}
          bannerStyle={scene.banner_style}
          continuesFromPrev={bannerContinuesFromPrev}
          continuesToNext={bannerContinuesToNext}
          isHardCut={true}
          isHookBanner={isFirst}
        />
      </AbsoluteFill>
    );
  }

  if (scene.render_lane === "illustrated_25d_cards" && scene.cards_25d_spec) {
    return (
      <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#f2d6a2" }}>
        <Illustrated25DPack
          spec={scene.cards_25d_spec as Card25DSceneContract}
          sceneFrame={localFrame}
          sceneDurationFrames={sceneDurationFrames}
          isSpeaking={isAnyWordActive}
          activeWord={activeWordObj?.word ?? null}
          wordProgress={activeWordProgress}
        />
      </AbsoluteFill>
    );
  }

  if (scene.render_lane === "progressive_3d" && scene.progressive_spec) {
    const pSpec = scene.progressive_spec as ProgressiveTransformationSpec;
    // En la escena final (splitCompareBaseline), alterna 00 Baseline (frames 0..26) → barrido → 06 Final
    // usando un solo contexto WebGL (estable en CPU/ANGLE, cero píxeles simulados).
    const isCompareFinale = Boolean(pSpec.splitCompareBaseline);
    const showBaselinePhase = isCompareFinale && localFrame < 26;
    const activeSpec: ProgressiveTransformationSpec = showBaselinePhase
      ? {
          ...pSpec,
          stageIndex: 0,
          stageId: "stage_00_baseline",
          label: "Baseline 3D",
          shortDelta: "Geometría base plana",
          progressPct: 0,
          isFinalShowcase: false,
          params: {
            motion: { enabled: false, waves: false, boatBuoyancy: false, radarAndBeaconSpin: false, particles: false },
            pbr: { enabled: false },
            reflections: { enabled: false },
            lighting: { enabled: false },
            volumetrics: { enabled: false },
            colorGrading: { enabled: false },
          },
        }
      : isCompareFinale && localFrame >= 26 && localFrame < 40
        ? { ...pSpec, transitionFromStage: 0 }
        : pSpec;

    return (
      <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#081224" }}>
        <ProgressiveScene3D
          spec={activeSpec}
          sceneFrame={localFrame}
          globalFrame={scene.start_ms ? Math.round((scene.start_ms / 1000) * fps) + localFrame : localFrame}
        />
        <ProgressiveHudOverlay
          spec={activeSpec}
          sceneFrame={isCompareFinale && localFrame >= 26 ? localFrame - 26 : localFrame}
        />
        <TopBanner
          text={showBaselinePhase ? "ANTES · BASELINE" : scene.banner_text}
          sceneFrame={localFrame}
          sceneDurationFrames={sceneDurationFrames}
          bannerStyle={showBaselinePhase ? "ribbon_blue" : scene.banner_style}
          continuesFromPrev={bannerContinuesFromPrev}
          continuesToNext={bannerContinuesToNext}
          isHardCut={true}
          isHookBanner={Boolean(pSpec.isHookPreview)}
        />
      </AbsoluteFill>
    );
  }

  if (scene.render_lane === "illustrated_25d" && scene.illustrated_spec) {
    return (
      <AbsoluteFill
        style={{
          opacity: isFlashWhite ? 1 : t,
          transform: layerTransform,
          overflow: "hidden",
        }}
      >
        <AbsoluteFill style={v8TransitionStyle}>
          <IllustratedCinema25D
            spec={scene.illustrated_spec as IllustratedSceneSpec}
            sceneFrame={localFrame}
            sceneDurationFrames={sceneDurationFrames}
            shotType={scene.shot_type}
            cameraMotion={scene.camera_motion}
            isSpeaking={isAnyWordActive}
            activeWord={activeWordObj?.word ?? null}
            wordProgress={activeWordProgress}
          />
        </AbsoluteFill>
        <KineticStageOverlay scene={scene} sceneFrame={localFrame} sceneDurationFrames={sceneDurationFrames} />
        <TopBanner
          text={scene.banner_text}
          sceneFrame={localFrame}
          sceneDurationFrames={sceneDurationFrames}
          bannerStyle={scene.banner_style}
          continuesFromPrev={bannerContinuesFromPrev}
          continuesToNext={bannerContinuesToNext}
          isHardCut={isHardCut}
          isHookBanner={Boolean(scene.retention_meta?.isHookWindow)}
        />
        <ColorGradeLayer grade={scene.color_grade} />
        <CinematicTransitionOverlay transition={transition} isFirst={isFirst} sceneFrame={localFrame} accentColor="#2DD4BF" />
        {flashOpacity > 0 ? (
          <AbsoluteFill style={{ backgroundColor: "#FFFFFF", opacity: flashOpacity, pointerEvents: "none" }} />
        ) : null}
      </AbsoluteFill>
    );
  }

  if (isStage3DBackground(scene.background_id)) {
    const autoGrade =
      scene.color_grade ||
      (scene.render_mode === "noir_cinematic"
        ? "noir_suspense"
        : scene.render_mode === "historical_3d"
          ? "warm_story"
          : scene.render_mode === "motion_graphics"
            ? "science_cool"
            : undefined);
    const sceneWords =
      captions.length > 0
        ? captions.filter((w) => w.endMs >= scene.start_ms && w.startMs <= scene.end_ms)
        : [];
    const effective3dFrame =
      scene.art_style_direction === "stop_motion"
        ? Math.floor(localFrame / 3) * 3
        : localFrame;
    const artFilter =
      scene.art_style_direction === "anime"
        ? "contrast(1.12) saturate(1.24)"
        : scene.art_style_direction === "realistic"
          ? "contrast(1.06) saturate(0.86)"
          : scene.art_style_direction === "stop_motion"
            ? "contrast(1.08) saturate(1.14) sepia(0.06)"
            : scene.art_style_direction === "documentary"
              ? "contrast(1.03) saturate(0.95)"
              : scene.art_style_direction === "cinematic"
                ? "contrast(1.1) saturate(1.06)"
                : undefined;
    const cinematicProfile = (scene.cinematic_profile ||
      resolveCinematicProfile({
        genre: scene.genre,
        era: scene.era,
        lighting: scene.lighting,
        renderMode: scene.render_mode,
        backgroundId: scene.background_id,
        worldSpec: scene.world_spec,
      })) as CinematicProfileSpec;
    const cinFilter = getCinematicFilterCss(cinematicProfile);
    const combinedFilter = [artFilter, cinFilter].filter(Boolean).join(" ") || undefined;
    return (
      <AbsoluteFill
        style={{
          opacity: isFlashWhite ? 1 : t,
          transform: layerTransform,
          overflow: "hidden",
          filter: combinedFilter,
        }}
      >
        <AbsoluteFill style={v8TransitionStyle}>
          <Stage3D
            backgroundId={scene.background_id}
            cameraMotion={scene.camera_motion}
            sceneFrame={effective3dFrame}
            sceneDurationFrames={sceneDurationFrames}
            characters={characters}
            isAnyWordActive={isAnyWordActive}
            activeWord={activeWordObj?.word ?? null}
            wordProgress={activeWordProgress}
            shotType={scene.shot_type}
            lighting={scene.lighting}
            cameraTargetId={scene.camera_target_id}
            interactiveProps3d={scene.interactive_props_3d}
            sceneActions={scene.scene_actions}
            genre={scene.genre}
            crowdCount={scene.crowd_count}
            worldSpec={scene.world_spec}
            cameraYOffset={scene.camera_y_offset}
            renderMode={scene.render_mode}
            sceneWords={sceneWords}
            sceneStartMs={scene.start_ms}
            bannerText={scene.banner_text}
            transition={transition}
            tensionLevel={scene.retention_meta?.tensionLevel}
            narrativeRole={scene.retention_meta?.narrativeRole}
            visualSubjectSpec={scene.visual_subject_spec ?? null}
            universeObjects3d={scene.universe_objects_3d ?? []}
            universalWorldBlueprint={(scene.universal_world_blueprint as any) ?? null}
            universalPropBlueprints={(scene.universal_prop_blueprints as any) ?? []}
            cinematicProfile={cinematicProfile}
          />
        </AbsoluteFill>
        <CinematicPostGradeOverlay
          profile={cinematicProfile}
          frame={Math.round((scene.start_ms / 1000) * fps) + localFrame}
        />

        <KineticStageOverlay
          scene={scene}
          sceneFrame={localFrame}
          sceneDurationFrames={sceneDurationFrames}
        />

        {(scene.depth_of_field || scene.camera_motion === "rack_focus") ? (
          <AbsoluteFill
            style={{
              pointerEvents: "none",
              background:
                "radial-gradient(ellipse 68% 58% at 50% 48%, rgba(0,0,0,0) 58%, rgba(2,6,23,0.42) 100%)",
            }}
          />
        ) : null}

        <StoryWidgets
          widget={scene.story_widget}
          sceneFrame={localFrame}
          sceneDurationFrames={sceneDurationFrames}
        />

        <SpeechBubble
          text={scene.speech_bubble}
          anchorX={bubbleAnchor?.x ?? 50}
          anchorY={bubbleAnchor?.y ?? 64}
          sceneFrame={localFrame}
          bubbleStyle={scene.bubble_style}
        />

        <TopBanner
          text={scene.banner_text}
          sceneFrame={localFrame}
          sceneDurationFrames={sceneDurationFrames}
          bannerStyle={scene.banner_style}
          continuesFromPrev={bannerContinuesFromPrev}
          continuesToNext={bannerContinuesToNext}
          isHardCut={isHardCut}
          isHookBanner={Boolean(scene.retention_meta?.isHookWindow)}
        />

        <ColorGradeLayer grade={autoGrade} />

        <ComicPanelLayer spec={scene.comic_panel} sceneFrame={localFrame} />

        <CinematicTransitionOverlay
          transition={transition}
          isFirst={isFirst}
          sceneFrame={localFrame}
          accentColor={scene.render_mode === "comic_3d" ? "#FACC15" : "#38BDF8"}
        />

        {flashOpacity > 0 ? (
          <AbsoluteFill
            style={{
              backgroundColor: "#FFFFFF",
              opacity: flashOpacity,
              pointerEvents: "none",
            }}
          />
        ) : null}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill
      style={{
        opacity: isFlashWhite ? 1 : t,
        transform: layerTransform,
        filter: transitionBlurPx > 0.2 ? `blur(${transitionBlurPx.toFixed(1)}px)` : undefined,
      }}
    >
      <SceneEnvironment
        backgroundId={scene.background_id}
        cameraMotion={scene.camera_motion}
        sceneFrame={localFrame}
        sceneDurationFrames={sceneDurationFrames}
        shotType={scene.shot_type}
        lighting={scene.lighting}
        worldAction={scene.world_action}
        mediaAsset={scene.media_asset}
        environmentAnimation={scene.environment_animation}
        subjectPos={subjectPos}
        impactEvents={interactionState.impactEvents}
        backLayer={
          <>
            <ProceduralAssetsLayer
              assets={scene.procedural_assets_json}
              layer="back"
              sceneFrame={localFrame}
            />
            <PropsLibrary
              propsList={scene.props_json}
              layer="back"
              sceneFrame={localFrame}
            />
          </>
        }
        frontLayer={
          <>
            <ProceduralAssetsLayer
              assets={scene.procedural_assets_json}
              layer="front"
              sceneFrame={localFrame}
            />
            <PropsLibrary
              propsList={scene.props_json}
              layer="front"
              sceneFrame={localFrame}
            />
          </>
        }
      >
        <ProceduralEffects effectId={scene.effect_id} sceneFrame={localFrame} />

        <ProceduralAssetsLayer
          assets={scene.procedural_assets_json}
          layer="mid"
          sceneFrame={localFrame}
        />

        <PropsLibrary
          propsList={scene.props_json}
          layer="mid"
          sceneFrame={localFrame}
        />

        {characters.map((character, idx) => {
          const isSpeaking =
            isAnyWordActive &&
            (character.speaking === true || (!hasExplicitSpeaker && idx === 0));
          return (
            <StickCharacter
              key={`${scene.scene_order}-${character.id}-${idx}`}
              character={character}
              sceneFrame={localFrame}
              sceneDurationFrames={sceneDurationFrames}
              isSpeaking={isSpeaking}
              activeWord={isSpeaking ? activeWordObj?.word ?? null : null}
              wordProgress={activeWordProgress}
              dialogueContext={dialogueContext}
              handTargets={interactionState.handTargetsByChar[character.id] ?? null}
              gazeOverride={interactionState.gazeOverridesByChar[character.id] ?? null}
              expressionOverride={
                (interactionState.expressionOverridesByChar[character.id] as
                  | typeof character.expression
                  | undefined) ?? null
              }
              recoilOffset={interactionState.recoilByChar[character.id] ?? null}
            />
          );
        })}

        <InteractiveWorldLayer
          doorsState={interactionState.doorsState}
          objectsState={interactionState.objectsState}
          emitters={interactionState.dynamicEmitters}
          sceneFrame={localFrame}
        />

        <SpeechBubble
          text={scene.speech_bubble}
          anchorX={bubbleAnchor?.x ?? 50}
          anchorY={bubbleAnchor?.y ?? 72}
          sceneFrame={localFrame}
          bubbleStyle={scene.bubble_style}
        />
      </SceneEnvironment>

      <MotionGraphics
        spec={scene.motion_graphic}
        sceneFrame={localFrame}
        sceneDurationFrames={sceneDurationFrames}
      />

      <TopBanner
        text={scene.banner_text}
        sceneFrame={localFrame}
        sceneDurationFrames={sceneDurationFrames}
        bannerStyle={scene.banner_style}
        continuesFromPrev={bannerContinuesFromPrev}
        continuesToNext={bannerContinuesToNext}
      />

      <MotionGraphicOverlay
        totalDurationFrames={totalDurationFrames}
        calloutText={scene.callout_text}
        sceneFrame={localFrame}
      />

      <ColorGradeLayer grade={scene.color_grade} />

      {flashOpacity > 0 ? (
        <AbsoluteFill
          style={{
            backgroundColor: "#FFFFFF",
            opacity: flashOpacity,
            pointerEvents: "none",
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

export const MainVideo: React.FC<MainVideoProps> = ({
  scenes,
  audioUrl,
  captions,
  durationInFrames,
  subtitleStyle = "viral_yellow",
  visualStylePreset,
  showPodcastVisualizer = false,
}) => {
  const { fps } = useVideoConfig();
  const sortedScenes = [...scenes].sort((a, b) => a.scene_order - b.scene_order);
  const resolvedAudioUrl = resolveMediaUrl(audioUrl);

  if (sortedScenes.length === 0) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: "#0f172a",
          color: "#f8fafc",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
          padding: 72,
          textAlign: "center",
        }}
      >
        <div
          style={{
            backgroundColor: "#FACC15",
            color: "#111827",
            fontWeight: 900,
            fontSize: 30,
            padding: "10px 24px",
            borderRadius: 999,
            marginBottom: 28,
          }}
        >
          IAVIDEO STUDIO 2.0
        </div>
        <div style={{ fontSize: 54, fontWeight: 900, marginBottom: 18 }}>
          Sin escenas todavía
        </div>
        <div style={{ fontSize: 30, color: "#94a3b8" }}>
          Agrega escenas en Supabase o usa /crear-video para generar el guion visual.
        </div>
      </AbsoluteFill>
    );
  }

  const totalFrames = Math.max(1, Math.round(durationInFrames));
  const bannerFlags = computeBannerContinuityFlags(sortedScenes);
  const motion3dBaseVideo =
    sortedScenes.find(
      (s) => s.render_lane === "motion_3d_studio" && s.motion_3d_spec?.baseVideoPath
    )?.motion_3d_spec?.baseVideoPath ?? null;
  const resolvedMotion3dUrl = resolveMediaUrl(motion3dBaseVideo);

  return (
    <AbsoluteFill style={{ backgroundColor: "#0f172a" }}>
      {resolvedAudioUrl ? <Audio src={resolvedAudioUrl} /> : null}
      {resolvedMotion3dUrl ? (
        <OffthreadVideo
          src={resolvedMotion3dUrl}
          muted
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : null}

      <AbsoluteFill style={getVisualStyleFilter(visualStylePreset)}>
        {sortedScenes.map((scene, index) => {
          const startFrame = Math.max(0, Math.round((scene.start_ms / 1000) * fps));
          const endFrame = Math.max(
            startFrame + 1,
            Math.round((scene.end_ms / 1000) * fps)
          );
          const isLast = index === sortedScenes.length - 1;
          const nextScene = !isLast ? sortedScenes[index + 1] : null;
          const nextTransition = nextScene?.transition ?? "hard_cut";
          const nextIsHardCut = nextTransition === "hard_cut" || nextTransition === "cut";
          const baseDuration = endFrame - startFrame;
          const extendedDuration = isLast
            ? Math.max(baseDuration, totalFrames - startFrame)
            : nextIsHardCut
              ? Math.min(totalFrames - startFrame, baseDuration)
              : Math.min(totalFrames - startFrame, baseDuration + CROSSFADE_FRAMES);

          if (extendedDuration <= 0) {
            return null;
          }

          return (
            <Sequence
              key={scene.id ?? `scene-${scene.scene_order}`}
              from={startFrame}
              durationInFrames={extendedDuration}
            >
              <SceneLayer
                scene={scene}
                isFirst={index === 0}
                sceneDurationFrames={baseDuration}
                totalDurationFrames={totalFrames}
                captions={captions}
                bannerContinuesFromPrev={bannerFlags[index]?.continuesFromPrev ?? false}
                bannerContinuesToNext={bannerFlags[index]?.continuesToNext ?? false}
              />
            </Sequence>
          );
        })}
      </AbsoluteFill>

      <VisualStyleLayer preset={visualStylePreset} />

      {showPodcastVisualizer ? <PodcastVisualizer captions={captions} /> : null}

      <AnimatedCaptions captions={captions} subtitleStyle={subtitleStyle} />
    </AbsoluteFill>
  );
};
