import Phaser from 'phaser';
import BootScene from './scenes/BootScene';
import PreloadScene from './scenes/PreloadScene';
import MainMenuScene from './scenes/MainMenuScene';
import HubScene from './scenes/HubScene';

// Panels
import SchoolPanel from './panels/SchoolPanel';
import StudioPanel from './panels/StudioPanel';
import WorkPanel from './panels/WorkPanel';
import PromotionPanel from './panels/PromotionPanel';
import ConcertPanel from './panels/ConcertPanel';
import ClipPanel from './panels/ClipPanel';
import TourPanel from './panels/TourPanel';
import SummaryPanel from './panels/SummaryPanel';
import EndingsPanel from './panels/EndingsPanel';
import SettingsPanel from './panels/SettingsPanel';
import EndOfDayPanel from './panels/EndOfDayPanel';
import SchoolExamPanel from './panels/SchoolExamPanel';
import BadEndingPanel from './panels/BadEndingPanel';
import GraduationPanel from './panels/GraduationPanel';
import SkillsPanel from './panels/SkillsPanel';
import TrackBuilderPanel from './panels/TrackBuilderPanel';
import TrackReleasePanel from './panels/TrackReleasePanel';
import TrackHistoryPanel from './panels/TrackHistoryPanel';

// Minigames
import TapGame from './minigames/TapGame';
import TimingGame from './minigames/TimingGame';
import HoldZoneGame from './minigames/HoldZoneGame';
import SequenceGame from './minigames/SequenceGame';

export const GameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 360,
  height: 640,
  parent: 'game-container',
  backgroundColor: '#1a1a2e',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [
    BootScene,
    PreloadScene,
    MainMenuScene,
    HubScene,
    SchoolPanel,
    StudioPanel,
    WorkPanel,
    PromotionPanel,
    ConcertPanel,
    ClipPanel,
    TourPanel,
    SummaryPanel,
    EndingsPanel,
    SettingsPanel,
    EndOfDayPanel,
    SchoolExamPanel,
    BadEndingPanel,
    GraduationPanel,
    SkillsPanel,
    TrackBuilderPanel,
    TrackReleasePanel,
    TrackHistoryPanel,
    TapGame,
    TimingGame,
    HoldZoneGame,
    SequenceGame,
  ],
};

