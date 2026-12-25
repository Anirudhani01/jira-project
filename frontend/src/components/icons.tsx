/**
 * The app's icon set. Every icon the UI uses is exported here under its Lucide name: an Animate UI
 * version (plays on hover, and when a parent such as a Button is hovered) where one exists with
 * the same glyph, otherwise the plain Lucide icon. Import icons from this module, not from
 * lucide-react, so the whole app stays consistent.
 */
import type { LucideProps } from 'lucide-react';
import type { ComponentType } from 'react';

import { CircleAlert as AnimatedAlertCircle } from './animate-ui/icons/circle-alert';
import { TriangleAlert as AnimatedAlertTriangle } from './animate-ui/icons/triangle-alert';
import { ArrowDown as AnimatedArrowDown } from './animate-ui/icons/arrow-down';
import { ArrowRight as AnimatedArrowRight } from './animate-ui/icons/arrow-right';
import { ArrowUp as AnimatedArrowUp } from './animate-ui/icons/arrow-up';
import { ChartColumn as AnimatedBarChart3 } from './animate-ui/icons/chart-column';
import { Bell as AnimatedBell } from './animate-ui/icons/bell';
import { Bookmark as AnimatedBookmark } from './animate-ui/icons/bookmark';
import { CalendarDays as AnimatedCalendarDays } from './animate-ui/icons/calendar-days';
import { Check as AnimatedCheck } from './animate-ui/icons/check';
import { CircleCheck as AnimatedCheckCircle2 } from './animate-ui/icons/circle-check';
import { ChevronDown as AnimatedChevronDown } from './animate-ui/icons/chevron-down';
import { ChevronLeft as AnimatedChevronLeft } from './animate-ui/icons/chevron-left';
import { ChevronRight as AnimatedChevronRight } from './animate-ui/icons/chevron-right';
import { ChevronUpDown as AnimatedChevronsUpDown } from './animate-ui/icons/chevron-up-down';
import { CircleQuestionMark as AnimatedCircleHelp } from './animate-ui/icons/circle-question-mark';
import { Eye as AnimatedEye } from './animate-ui/icons/eye';
import { EyeOff as AnimatedEyeOff } from './animate-ui/icons/eye-off';
import { FileText as AnimatedFileText } from './animate-ui/icons/file-text';
import { Info as AnimatedInfo } from './animate-ui/icons/info';
import { Kanban as AnimatedKanban } from './animate-ui/icons/kanban';
import { KeyRound as AnimatedKeyRound } from './animate-ui/icons/key-round';
import { Link2 as AnimatedLink2 } from './animate-ui/icons/link-2';
import { List as AnimatedList } from './animate-ui/icons/list';
import { Lock as AnimatedLock } from './animate-ui/icons/lock';
import { Menu as AnimatedMenu } from './animate-ui/icons/menu';
import { MessageSquare as AnimatedMessageSquare } from './animate-ui/icons/message-square';
import { Minus as AnimatedMinus } from './animate-ui/icons/minus';
import { Moon as AnimatedMoon } from './animate-ui/icons/moon';
import { Ellipsis as AnimatedMoreHorizontal } from './animate-ui/icons/ellipsis';
import { Pencil as AnimatedPencil } from './animate-ui/icons/pencil';
import { Plus as AnimatedPlus } from './animate-ui/icons/plus';
import { Search as AnimatedSearch } from './animate-ui/icons/search';
import { Settings as AnimatedSettings } from './animate-ui/icons/settings';
import { SlidersHorizontal as AnimatedSlidersHorizontal } from './animate-ui/icons/sliders-horizontal';
import { Star as AnimatedStar } from './animate-ui/icons/star';
import { Sun as AnimatedSun } from './animate-ui/icons/sun';
import { Trash2 as AnimatedTrash2 } from './animate-ui/icons/trash-2';
import { Users as AnimatedUsers } from './animate-ui/icons/users';
import { X as AnimatedX } from './animate-ui/icons/x';
import { Zap as AnimatedZap } from './animate-ui/icons/zap';

import { ArrowLeft as AnimatedArrowLeft } from './animate-ui/icons/arrow-left';
import { ChevronUp as AnimatedChevronUp } from './animate-ui/icons/chevron-up';
import { ClipboardList as AnimatedClipboardList } from './animate-ui/icons/clipboard-list';
import { House as AnimatedHome } from './animate-ui/icons/house';
import { LayoutDashboard as AnimatedLayoutDashboard } from './animate-ui/icons/layout-dashboard';
import { Mail as AnimatedMail } from './animate-ui/icons/mail';
import { PanelLeftClose as AnimatedPanelLeftClose } from './animate-ui/icons/panel-left-close';
import { PanelLeftOpen as AnimatedPanelLeftOpen } from './animate-ui/icons/panel-left-open';
import { UserRound as AnimatedUserRound } from './animate-ui/icons/user-round';

export type { LucideProps } from 'lucide-react';
/** Any icon from this module (animated or static). */
export type LucideIcon = ComponentType<LucideProps>;

type AnimatedIconComponent = ComponentType<Record<string, unknown>>;

/** Wraps an Animate UI icon so it takes Lucide's props and size (24) and animates on hover. */
function animated(Icon: AnimatedIconComponent, name: string): LucideIcon {
  function AppIcon({ size = 24, ...props }: LucideProps) {
    return <Icon size={Number(size)} animateOnHover {...props} />;
  }
  AppIcon.displayName = name;
  return AppIcon;
}

export const AlertCircle = animated(AnimatedAlertCircle, 'AlertCircle');
export const AlertTriangle = animated(AnimatedAlertTriangle, 'AlertTriangle');
export const ArrowDown = animated(AnimatedArrowDown, 'ArrowDown');
export const ArrowRight = animated(AnimatedArrowRight, 'ArrowRight');
export const ArrowUp = animated(AnimatedArrowUp, 'ArrowUp');
export const BarChart3 = animated(AnimatedBarChart3, 'BarChart3');
export const Bell = animated(AnimatedBell, 'Bell');
export const Bookmark = animated(AnimatedBookmark, 'Bookmark');
export const CalendarDays = animated(AnimatedCalendarDays, 'CalendarDays');
export const Check = animated(AnimatedCheck, 'Check');
export const CheckCircle2 = animated(AnimatedCheckCircle2, 'CheckCircle2');
export const ChevronDown = animated(AnimatedChevronDown, 'ChevronDown');
export const ChevronLeft = animated(AnimatedChevronLeft, 'ChevronLeft');
export const ChevronRight = animated(AnimatedChevronRight, 'ChevronRight');
export const ChevronsUpDown = animated(AnimatedChevronsUpDown, 'ChevronsUpDown');
export const CircleHelp = animated(AnimatedCircleHelp, 'CircleHelp');
export const Eye = animated(AnimatedEye, 'Eye');
export const EyeOff = animated(AnimatedEyeOff, 'EyeOff');
export const FileText = animated(AnimatedFileText, 'FileText');
export const Info = animated(AnimatedInfo, 'Info');
export const Kanban = animated(AnimatedKanban, 'Kanban');
export const KeyRound = animated(AnimatedKeyRound, 'KeyRound');
export const Link2 = animated(AnimatedLink2, 'Link2');
export const List = animated(AnimatedList, 'List');
export const Lock = animated(AnimatedLock, 'Lock');
export const Menu = animated(AnimatedMenu, 'Menu');
export const MessageSquare = animated(AnimatedMessageSquare, 'MessageSquare');
export const Minus = animated(AnimatedMinus, 'Minus');
export const Moon = animated(AnimatedMoon, 'Moon');
export const MoreHorizontal = animated(AnimatedMoreHorizontal, 'MoreHorizontal');
export const Pencil = animated(AnimatedPencil, 'Pencil');
export const Plus = animated(AnimatedPlus, 'Plus');
export const Search = animated(AnimatedSearch, 'Search');
export const Settings = animated(AnimatedSettings, 'Settings');
export const SlidersHorizontal = animated(AnimatedSlidersHorizontal, 'SlidersHorizontal');
export const Star = animated(AnimatedStar, 'Star');
export const Sun = animated(AnimatedSun, 'Sun');
export const Trash2 = animated(AnimatedTrash2, 'Trash2');
export const Users = animated(AnimatedUsers, 'Users');
export const X = animated(AnimatedX, 'X');
export const Zap = animated(AnimatedZap, 'Zap');

export const ArrowLeft = animated(AnimatedArrowLeft, 'ArrowLeft');
export const ChevronUp = animated(AnimatedChevronUp, 'ChevronUp');
export const ClipboardList = animated(AnimatedClipboardList, 'ClipboardList');
export const Home = animated(AnimatedHome, 'Home');
export const LayoutDashboard = animated(AnimatedLayoutDashboard, 'LayoutDashboard');
export const Mail = animated(AnimatedMail, 'Mail');
export const PanelLeftClose = animated(AnimatedPanelLeftClose, 'PanelLeftClose');
export const PanelLeftOpen = animated(AnimatedPanelLeftOpen, 'PanelLeftOpen');
export const UserRound = animated(AnimatedUserRound, 'UserRound');

// No animated version with the same glyph (or, for Loader2, it already spins): plain Lucide.
export {
  ArrowRightLeft,
  Bold,
  Bug,
  CheckSquare,
  ChevronsDown,
  ChevronsUp,
  CircleDot,
  Code,
  CornerDownLeft,
  Equal,
  FolderKanban,
  GitBranch,
  GripVertical,
  Italic,
  Keyboard,
  LayoutGrid,
  LayoutList,
  ListTodo,
  ListTree,
  Loader2,
  Monitor,
  Rows3,
  ScrollText,
  Settings2,
  Target,
  UserPlus,
} from 'lucide-react';
