import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  CountryTrack,
  DraftEventDefaults,
  EventLocation,
  EventRelation,
  getEventTrackIds,
  HistoryEvent,
  Project,
  StudyOptions,
  TrackColor,
  ViewOrientation,
  WorkspaceMode,
} from '../types/timeline';
import {
  createEastAsiaModernTemplate,
  createEmptyProject,
  TRACK_COLOR_PRESETS,
} from '../data/sampleProjects';

interface ScrollRequest {
  eventId: string;
  nonce: number;
}

interface TimelineStoreState {
  projects: Project[];
  activeProjectId: string;

  // Workspace UI
  showHome: boolean;
  mode: WorkspaceMode;
  darkMode: boolean;
  sidebarOpen: boolean;
  mapOpen: boolean;
  mapExpanded: boolean;
  viewOrientation: ViewOrientation;
  zoomLevel: number; // 0.5 (century compact) ~ 2.5 (detailed year)
  showRelations: boolean;
  compressEmptyGaps: boolean;
  allSummariesExpanded: boolean;
  summaryToggleVersion: number;

  // Filters
  selectedTags: string[];
  searchQuery: string;

  // Cross-component sync
  selectedEventId: string | null;
  hoveredYear: number | null;
  visibleYearRange: [number, number] | null;
  timeSyncMapFilter: boolean;
  scrollRequest: ScrollRequest | null;

  // Study mode
  studyOptions: StudyOptions;
  revealedEventIds: string[];

  // Editor drawer
  drawerOpen: boolean;
  editingEventId: string | null;
  draftDefaults: DraftEventDefaults | null;

  // User-saved reusable locations & custom tags
  savedLocations: EventLocation[];
  savedCustomTags: string[];

  // Project actions
  goHome: () => void;
  setActiveProject: (projectId: string) => void;
  updateProjectTitle: (title: string) => void;
  createProject: (title?: string) => void;
  resetToDefaultTemplate: () => void;
  importProjectJson: (project: Project) => void;
  deleteProject: (projectId: string) => void;

  // Track actions
  addTrack: (name: string, color?: TrackColor) => void;
  updateTrack: (trackId: string, patch: Partial<Omit<CountryTrack, 'id'>>) => void;
  deleteTrack: (trackId: string) => void;
  toggleTrackVisibility: (trackId: string) => void;
  moveTrackOrder: (trackId: string, direction: 'up' | 'down') => void;
  reorderTracks: (sourceTrackId: string, targetTrackId: string) => void;

  // Event actions
  addEvent: (event: Omit<HistoryEvent, 'id'>) => HistoryEvent;
  updateEvent: (eventId: string, patch: Partial<Omit<HistoryEvent, 'id'>>) => void;
  deleteEvent: (eventId: string) => void;
  toggleEventReview: (eventId: string) => void;

  // Relation (causality arrow) actions
  addRelation: (fromEventId: string, toEventId: string, label?: string) => void;
  updateRelation: (
    relationId: string,
    patch: Partial<Omit<EventRelation, 'id'>>
  ) => void;
  deleteRelation: (relationId: string) => void;
  toggleShowRelations: () => void;
  toggleCompressEmptyGaps: () => void;
  toggleAllSummaries: () => void;

  // UI actions
  setMode: (mode: WorkspaceMode) => void;
  toggleDarkMode: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setMapOpen: (open: boolean) => void;
  toggleMapOpen: () => void;
  setMapExpanded: (expanded: boolean) => void;
  setViewOrientation: (orientation: ViewOrientation) => void;
  setZoomLevel: (zoom: number) => void;
  toggleTagFilter: (tag: string) => void;
  clearFilters: () => void;
  setSearchQuery: (query: string) => void;

  // Sync actions
  selectEvent: (eventId: string | null, options?: { scrollTimeline?: boolean }) => void;
  setHoveredYear: (year: number | null) => void;
  setVisibleYearRange: (range: [number, number] | null) => void;
  toggleTimeSyncMapFilter: () => void;
  jumpToEventInStudyMode: (eventId: string) => void;

  // Study actions
  setStudyOption: <K extends keyof StudyOptions>(key: K, value: StudyOptions[K]) => void;
  toggleRevealEvent: (eventId: string) => void;
  revealAllEvents: () => void;
  resetRevealedEvents: () => void;

  // Drawer actions
  openNewEventDrawer: (defaults?: DraftEventDefaults) => void;
  openEditEventDrawer: (eventId: string) => void;
  closeDrawer: () => void;

  // Saved location & custom tag actions
  saveLocation: (location: EventLocation) => void;
  deleteSavedLocation: (name: string) => void;
  saveCustomTag: (tag: string) => void;
  deleteSavedCustomTag: (tag: string) => void;
}

function mutateActiveProject(
  projects: Project[],
  activeProjectId: string,
  updater: (project: Project) => Project
): Project[] {
  const now = new Date().toISOString();
  return projects.map((p) =>
    p.id === activeProjectId ? { ...updater(p), updatedAt: now } : p
  );
}

function upsertSavedLocation(
  list: EventLocation[],
  location?: EventLocation
): EventLocation[] {
  if (!location || !location.name.trim()) return list;
  const cleaned: EventLocation = {
    name: location.name.trim(),
    lat: location.lat,
    lng: location.lng,
  };
  const filtered = list.filter((item) => item.name !== cleaned.name);
  return [cleaned, ...filtered];
}

export const useTimelineStore = create<TimelineStoreState>()(
  persist(
    (set, get) => ({
      projects: [],
      activeProjectId: '',

      showHome: true,
      mode: 'edit',
      darkMode: false,
      sidebarOpen: true,
      mapOpen: false,
      mapExpanded: false,
      viewOrientation: 'horizontal',
      zoomLevel: 1.2,
      showRelations: true,
      compressEmptyGaps: true,
      allSummariesExpanded: true,
      summaryToggleVersion: 0,

      selectedTags: [],
      searchQuery: '',

      selectedEventId: null,
      hoveredYear: null,
      visibleYearRange: null,
      timeSyncMapFilter: true,
      scrollRequest: null,

      studyOptions: {
        hideYear: false,
        hideTitle: false,
        hideSummary: false,
        reviewOnly: false,
      },
      revealedEventIds: [],

      drawerOpen: false,
      editingEventId: null,
      draftDefaults: null,

      savedLocations: [],
      savedCustomTags: [],

      goHome: () =>
        set({
          showHome: true,
          selectedEventId: null,
          drawerOpen: false,
          editingEventId: null,
        }),

      setActiveProject: (projectId) =>
        set({
          activeProjectId: projectId,
          showHome: false,
          selectedEventId: null,
          drawerOpen: false,
          editingEventId: null,
          selectedTags: [],
          searchQuery: '',
          revealedEventIds: [],
        }),

      updateProjectTitle: (title) =>
        set((state) => ({
          projects: mutateActiveProject(state.projects, state.activeProjectId, (p) => ({
            ...p,
            title: title.trim() || p.title,
          })),
        })),

      createProject: (title) => {
        const newProj = createEmptyProject(title);
        set((state) => ({
          projects: [newProj, ...state.projects],
          activeProjectId: newProj.id,
          showHome: false,
          selectedEventId: null,
          drawerOpen: false,
          mode: 'edit',
        }));
      },

      resetToDefaultTemplate: () => {
        const fresh = createEastAsiaModernTemplate();
        set((state) => {
          const exists = state.projects.some((p) => p.id === fresh.id);
          const projects = exists
            ? state.projects.map((p) => (p.id === fresh.id ? fresh : p))
            : [fresh, ...state.projects];
          return {
            projects,
            activeProjectId: fresh.id,
            showHome: false,
            selectedEventId: null,
            drawerOpen: false,
            selectedTags: [],
            searchQuery: '',
          };
        });
      },

      importProjectJson: (project) => {
        const imported: Project = {
          ...project,
          id: `imported-${Date.now()}`,
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({
          projects: [imported, ...state.projects],
          activeProjectId: imported.id,
          showHome: false,
          selectedEventId: null,
          drawerOpen: false,
        }));
      },

      deleteProject: (projectId) => {
        set((state) => {
          const remaining = state.projects.filter((p) => p.id !== projectId);
          if (remaining.length === 0) {
            return {
              projects: [],
              activeProjectId: '',
              showHome: true,
              selectedEventId: null,
              drawerOpen: false,
            };
          }
          const nextActive =
            state.activeProjectId === projectId ? remaining[0].id : state.activeProjectId;
          return {
            projects: remaining,
            activeProjectId: nextActive,
            selectedEventId: null,
            drawerOpen: false,
          };
        });
      },

      addTrack: (name, color) => {
        set((state) => ({
          projects: mutateActiveProject(state.projects, state.activeProjectId, (p) => {
            const preset =
              color || TRACK_COLOR_PRESETS[p.tracks.length % TRACK_COLOR_PRESETS.length].color;
            const newTrack: CountryTrack = {
              id: `track-${Date.now()}`,
              name: name.trim() || `트랙 ${p.tracks.length + 1}`,
              color: preset,
              isVisible: true,
              order: p.tracks.length,
            };
            return { ...p, tracks: [...p.tracks, newTrack] };
          }),
        }));
      },

      updateTrack: (trackId, patch) => {
        set((state) => ({
          projects: mutateActiveProject(state.projects, state.activeProjectId, (p) => ({
            ...p,
            tracks: p.tracks.map((t) => (t.id === trackId ? { ...t, ...patch } : t)),
          })),
        }));
      },

      deleteTrack: (trackId) => {
        set((state) => ({
          projects: mutateActiveProject(state.projects, state.activeProjectId, (p) => {
            if (p.tracks.length <= 1) return p;
            const tracks = p.tracks
              .filter((t) => t.id !== trackId)
              .map((t, idx) => ({ ...t, order: idx }));
            const events = p.events.reduce<HistoryEvent[]>((acc, ev) => {
              const remainingIds = getEventTrackIds(ev).filter((id) => id !== trackId);
              if (remainingIds.length === 0) return acc;
              acc.push({
                ...ev,
                trackId: remainingIds[0],
                trackIds: remainingIds.length > 1 ? remainingIds : undefined,
              });
              return acc;
            }, []);
            const survivingEventIds = new Set(events.map((e) => e.id));
            const relations = (p.relations || []).filter(
              (r) => survivingEventIds.has(r.fromEventId) && survivingEventIds.has(r.toEventId)
            );
            return { ...p, tracks, events, relations };
          }),
        }));
      },

      toggleTrackVisibility: (trackId) => {
        set((state) => ({
          projects: mutateActiveProject(state.projects, state.activeProjectId, (p) => ({
            ...p,
            tracks: p.tracks.map((t) =>
              t.id === trackId ? { ...t, isVisible: !t.isVisible } : t
            ),
          })),
        }));
      },

      moveTrackOrder: (trackId, direction) => {
        set((state) => ({
          projects: mutateActiveProject(state.projects, state.activeProjectId, (p) => {
            const sorted = [...p.tracks].sort((a, b) => a.order - b.order);
            const idx = sorted.findIndex((t) => t.id === trackId);
            const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
            if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return p;
            const swapped = [...sorted];
            [swapped[idx], swapped[targetIdx]] = [swapped[targetIdx], swapped[idx]];
            return {
              ...p,
              tracks: swapped.map((t, i) => ({ ...t, order: i })),
            };
          }),
        }));
      },

      reorderTracks: (sourceTrackId, targetTrackId) => {
        if (sourceTrackId === targetTrackId) return;
        set((state) => ({
          projects: mutateActiveProject(state.projects, state.activeProjectId, (p) => {
            const sorted = [...p.tracks].sort((a, b) => a.order - b.order);
            const fromIdx = sorted.findIndex((t) => t.id === sourceTrackId);
            const toIdx = sorted.findIndex((t) => t.id === targetTrackId);
            if (fromIdx < 0 || toIdx < 0) return p;
            const reordered = [...sorted];
            const [moved] = reordered.splice(fromIdx, 1);
            reordered.splice(toIdx, 0, moved);
            return {
              ...p,
              tracks: reordered.map((t, i) => ({ ...t, order: i })),
            };
          }),
        }));
      },

      addEvent: (eventInput) => {
        const newEvent: HistoryEvent = {
          ...eventInput,
          id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        };
        set((state) => ({
          projects: mutateActiveProject(state.projects, state.activeProjectId, (p) => ({
            ...p,
            events: [...p.events, newEvent],
          })),
          savedLocations: upsertSavedLocation(state.savedLocations, newEvent.location),
          selectedEventId: newEvent.id,
        }));
        return newEvent;
      },

      updateEvent: (eventId, patch) => {
        set((state) => ({
          projects: mutateActiveProject(state.projects, state.activeProjectId, (p) => ({
            ...p,
            events: p.events.map((e) => (e.id === eventId ? { ...e, ...patch } : e)),
          })),
          savedLocations: upsertSavedLocation(state.savedLocations, patch.location),
        }));
      },

      deleteEvent: (eventId) => {
        set((state) => ({
          projects: mutateActiveProject(state.projects, state.activeProjectId, (p) => ({
            ...p,
            events: p.events.filter((e) => e.id !== eventId),
            relations: (p.relations || []).filter(
              (r) => r.fromEventId !== eventId && r.toEventId !== eventId
            ),
          })),
          selectedEventId: state.selectedEventId === eventId ? null : state.selectedEventId,
          drawerOpen: state.editingEventId === eventId ? false : state.drawerOpen,
          editingEventId: state.editingEventId === eventId ? null : state.editingEventId,
        }));
      },

      addRelation: (fromEventId, toEventId, label) => {
        if (!fromEventId || !toEventId || fromEventId === toEventId) return;
        set((state) => ({
          projects: mutateActiveProject(state.projects, state.activeProjectId, (p) => {
            const existing = p.relations || [];
            if (
              existing.some(
                (r) => r.fromEventId === fromEventId && r.toEventId === toEventId
              )
            ) {
              return p;
            }
            const newRel: EventRelation = {
              id: `rel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              fromEventId,
              toEventId,
              label: label?.trim() || undefined,
            };
            return { ...p, relations: [...existing, newRel] };
          }),
        }));
      },

      updateRelation: (relationId, patch) => {
        set((state) => ({
          projects: mutateActiveProject(state.projects, state.activeProjectId, (p) => ({
            ...p,
            relations: (p.relations || []).map((r) =>
              r.id === relationId ? { ...r, ...patch } : r
            ),
          })),
        }));
      },

      deleteRelation: (relationId) => {
        set((state) => ({
          projects: mutateActiveProject(state.projects, state.activeProjectId, (p) => ({
            ...p,
            relations: (p.relations || []).filter((r) => r.id !== relationId),
          })),
        }));
      },

      toggleShowRelations: () => set((state) => ({ showRelations: !state.showRelations })),
      toggleCompressEmptyGaps: () =>
        set((state) => ({ compressEmptyGaps: !state.compressEmptyGaps })),
      toggleAllSummaries: () =>
        set((state) => ({
          allSummariesExpanded: !state.allSummariesExpanded,
          summaryToggleVersion: state.summaryToggleVersion + 1,
        })),

      toggleEventReview: (eventId) => {
        set((state) => ({
          projects: mutateActiveProject(state.projects, state.activeProjectId, (p) => ({
            ...p,
            events: p.events.map((e) =>
              e.id === eventId ? { ...e, needsReview: !e.needsReview } : e
            ),
          })),
        }));
      },

      setMode: (mode) =>
        set((state) => ({
          mode,
          drawerOpen: mode === 'edit' ? state.drawerOpen : false,
          mapExpanded: mode === 'quiz' ? false : state.mapExpanded,
        })),

      toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setMapOpen: (open) => set({ mapOpen: open, mapExpanded: open ? get().mapExpanded : false }),
      toggleMapOpen: () =>
        set((state) => ({
          mapOpen: !state.mapOpen,
          mapExpanded: !state.mapOpen ? state.mapExpanded : false,
        })),
      setMapExpanded: (expanded) => set({ mapExpanded: expanded }),
      setViewOrientation: (viewOrientation) => set({ viewOrientation }),
      setZoomLevel: (zoomLevel) =>
        set({ zoomLevel: Math.max(0.1, Math.min(2.5, Number(zoomLevel.toFixed(2)))) }),

      toggleTagFilter: (tag) =>
        set((state) => ({
          selectedTags: state.selectedTags.includes(tag)
            ? state.selectedTags.filter((t) => t !== tag)
            : [...state.selectedTags, tag],
        })),

      clearFilters: () =>
        set((state) => ({
          selectedTags: [],
          searchQuery: '',
          studyOptions: { ...state.studyOptions, reviewOnly: false },
        })),

      setSearchQuery: (searchQuery) => set({ searchQuery }),

      selectEvent: (eventId, options) =>
        set((state) => ({
          selectedEventId: eventId,
          scrollRequest:
            eventId && options?.scrollTimeline
              ? { eventId, nonce: Date.now() }
              : state.scrollRequest,
        })),

      setHoveredYear: (hoveredYear) => set({ hoveredYear }),
      setVisibleYearRange: (visibleYearRange) => set({ visibleYearRange }),
      toggleTimeSyncMapFilter: () =>
        set((state) => ({ timeSyncMapFilter: !state.timeSyncMapFilter })),

      jumpToEventInStudyMode: (eventId) =>
        set((state) => ({
          mode: 'study',
          drawerOpen: false,
          selectedEventId: eventId,
          selectedTags: [],
          searchQuery: '',
          studyOptions: { ...state.studyOptions, reviewOnly: false },
          scrollRequest: { eventId, nonce: Date.now() },
        })),

      setStudyOption: (key, value) =>
        set((state) => ({
          studyOptions: { ...state.studyOptions, [key]: value },
          revealedEventIds:
            key === 'hideYear' || key === 'hideTitle' || key === 'hideSummary'
              ? []
              : state.revealedEventIds,
        })),

      toggleRevealEvent: (eventId) =>
        set((state) => ({
          revealedEventIds: state.revealedEventIds.includes(eventId)
            ? state.revealedEventIds.filter((id) => id !== eventId)
            : [...state.revealedEventIds, eventId],
        })),

      revealAllEvents: () => {
        const active = get().projects.find((p) => p.id === get().activeProjectId);
        if (!active) return;
        set({ revealedEventIds: active.events.map((e) => e.id) });
      },

      resetRevealedEvents: () => set({ revealedEventIds: [] }),

      openNewEventDrawer: (defaults) =>
        set({
          drawerOpen: true,
          editingEventId: null,
          draftDefaults: defaults || null,
        }),

      openEditEventDrawer: (eventId) =>
        set({
          drawerOpen: true,
          editingEventId: eventId,
          draftDefaults: null,
          selectedEventId: eventId,
        }),

      closeDrawer: () =>
        set({
          drawerOpen: false,
          editingEventId: null,
          draftDefaults: null,
        }),

      saveLocation: (location) =>
        set((state) => ({
          savedLocations: upsertSavedLocation(state.savedLocations, location),
        })),

      deleteSavedLocation: (name) =>
        set((state) => ({
          savedLocations: state.savedLocations.filter((item) => item.name !== name),
        })),

      saveCustomTag: (tag) => {
        const cleaned = tag.trim().replace(/^#/, '');
        if (!cleaned) return;
        set((state) => ({
          savedCustomTags: state.savedCustomTags.includes(cleaned)
            ? state.savedCustomTags
            : [...state.savedCustomTags, cleaned],
        }));
      },

      deleteSavedCustomTag: (tag) =>
        set((state) => ({
          savedCustomTags: state.savedCustomTags.filter((t) => t !== tag),
        })),
    }),
    {
      name: 'chrono-studio-storage-v1',
      partialize: (state) => ({
        projects: state.projects,
        activeProjectId: state.activeProjectId,
        darkMode: state.darkMode,
        viewOrientation: state.viewOrientation,
        zoomLevel: state.zoomLevel,
        showRelations: state.showRelations,
        compressEmptyGaps: state.compressEmptyGaps,
        allSummariesExpanded: state.allSummariesExpanded,
        timeSyncMapFilter: state.timeSyncMapFilter,
        savedLocations: state.savedLocations,
        savedCustomTags: state.savedCustomTags,
      }),
    }
  )
);

export function useActiveProject(): Project {
  const projects = useTimelineStore((s) => s.projects);
  const activeProjectId = useTimelineStore((s) => s.activeProjectId);
  return projects.find((p) => p.id === activeProjectId) || projects[0];
}
