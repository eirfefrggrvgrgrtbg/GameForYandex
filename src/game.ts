import Phaser from 'phaser';
import BootScene from './scenes/BootScene';
import PreloadScene from './scenes/PreloadScene';
import MainMenuScene from './scenes/MainMenuScene';
import HubScene from './scenes/HubScene';
import StoryOverlayScene from './scenes/StoryOverlayScene';

// Panels
import SchoolPanel from './panels/SchoolPanel';
import StudioPanel from './panels/StudioPanel';
import WorkPanel from './panels/WorkPanel';
import PromotionPanel from './panels/PromotionPanel';
import ConcertPanel from './panels/ConcertPanel';
import ConcertRunPanel from './panels/ConcertRunPanel';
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
import TrackReviewPanel from './panels/TrackReviewPanel';
import TrackHistoryPanel from './panels/TrackHistoryPanel';
import EventModal from './panels/EventModal';
import EventHistoryPanel from './panels/EventHistoryPanel';
import StageUnlockModal from './panels/StageUnlockModal';
import RetirementChoiceModal from './panels/RetirementChoiceModal';
import CareerSummaryPanel from './panels/CareerSummaryPanel';
import CareerResultsPanel from './panels/CareerResultsPanel';
import PremiumShopPanel from './panels/PremiumShopPanel';
import EquipmentShopPanel from './panels/EquipmentShopPanel';
import FeatPanel from './panels/FeatPanel';
import TrackSummaryPanel from './panels/TrackSummaryPanel';
import DebugPanel from './panels/DebugPanel';
import HowToPlayPanel from './panels/HowToPlayPanel';
import ResultRewardModal from './panels/ResultRewardModal';

// Scenes
import EndingScene from './scenes/EndingScene';

// Minigames
import TapGame from './minigames/TapGame';
import TimingGame from './minigames/TimingGame';
import HoldZoneGame from './minigames/HoldZoneGame';
import SequenceGame from './minigames/SequenceGame';
import ClipShootingGame from './minigames/ClipShootingGame';
import TourRussiaQuizGame from './minigames/TourRussiaQuizGame';

export const GameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 390,
  height: 844,
  parent: 'game-container',
  backgroundColor: '#1a1a2e',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    expandParent: true,
    autoRound: true
  },
  scene: [
    BootScene,
    PreloadScene,
    MainMenuScene,
    StoryOverlayScene,
    HubScene,
    SchoolPanel,
    StudioPanel,
    WorkPanel,
    PromotionPanel,
    ConcertPanel,
    ConcertRunPanel,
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
    TrackReviewPanel,
    TrackHistoryPanel,
    EventModal,
    EventHistoryPanel,
    StageUnlockModal,
    RetirementChoiceModal,
    CareerSummaryPanel,
    CareerResultsPanel,
    PremiumShopPanel,
    EquipmentShopPanel,
    FeatPanel,
    TrackSummaryPanel,
    EndingScene,
    TapGame,
    TimingGame,
    HoldZoneGame,
    SequenceGame,
    ClipShootingGame,
    TourRussiaQuizGame,
    ...(import.meta.env.DEV ? [DebugPanel] : []),
    HowToPlayPanel,
    ResultRewardModal,
  ],
};

