import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { db, isQuotaError, type User } from '../firebase';
import {
  COLLECTIONS,
  SITE_CONFIG_DOC_ID,
  SUPER_ADMIN_EMAIL,
  type AnnouncementRecord,
  type CustomModuleRecord,
  type CustomQuestionRecord,
  type SiteConfigRecord,
  type StudyNoteRecord,
} from '../types/cms';
import type { ModuleGroupId } from '../types/training';

export interface CmsState {
  siteConfig: SiteConfigRecord | null;
  announcements: AnnouncementRecord[];
  customModules: CustomModuleRecord[];
  customQuestions: CustomQuestionRecord[];
  studyNotes: StudyNoteRecord[];
  isAdmin: boolean;
  isSuperAdmin: boolean;
  roleChecking: boolean;
  cmsLoaded: boolean;
  cmsError: string | null;
}

export function useCmsContent(user: User | null, authReady: boolean): CmsState {
  const [siteConfig, setSiteConfig] = useState<SiteConfigRecord | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [customModules, setCustomModules] = useState<CustomModuleRecord[]>([]);
  const [customQuestions, setCustomQuestions] = useState<CustomQuestionRecord[]>([]);
  const [studyNotes, setStudyNotes] = useState<StudyNoteRecord[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [roleChecking, setRoleChecking] = useState(false);
  const [cmsLoaded, setCmsLoaded] = useState(false);
  const [cmsError, setCmsError] = useState<string | null>(null);

  const isSuperAdmin = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === SUPER_ADMIN_EMAIL
  );

  // Verify admin role against trusted /admins/{uid} document when signed in
  useEffect(() => {
    if (!authReady) return;
    if (!user || !user.emailVerified) {
      setIsAdmin(false);
      setRoleChecking(false);
      return;
    }
    if (isSuperAdmin) {
      setIsAdmin(true);
      setRoleChecking(false);
      return;
    }

    let cancelled = false;
    setRoleChecking(true);
    getDoc(doc(db, COLLECTIONS.admins, user.uid))
      .then((snap) => {
        if (!cancelled) {
          setIsAdmin(snap.exists());
          setRoleChecking(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsAdmin(false);
          setRoleChecking(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user, isSuperAdmin]);

  // Live public listeners (no login required, strictly bounded with where('isPublic', '==', true))
  useEffect(() => {
    let loadedCount = 0;
    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= 5) setCmsLoaded(true);
    };

    const handleErr = (error: unknown) => {
      if (isQuotaError(error)) {
        setCmsError('Daily database read quota reached. Built-in training content remains available.');
      }
      markLoaded();
    };

    const unsubConfig = onSnapshot(
      doc(db, COLLECTIONS.siteConfig, SITE_CONFIG_DOC_ID),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setSiteConfig({
            isPublic: true,
            hubTitle: typeof d.hubTitle === 'string' ? d.hubTitle : '',
            hubSubtitle: typeof d.hubSubtitle === 'string' ? d.hubSubtitle : '',
            footerNotice: typeof d.footerNotice === 'string' ? d.footerNotice : '',
            hiddenModuleIds: Array.isArray(d.hiddenModuleIds)
              ? d.hiddenModuleIds.filter((x): x is string => typeof x === 'string')
              : [],
            hiddenQuestionIds: Array.isArray(d.hiddenQuestionIds)
              ? d.hiddenQuestionIds.filter((x): x is string => typeof x === 'string')
              : [],
            updatedBy: typeof d.updatedBy === 'string' ? d.updatedBy : '',
            createdAt: (d.createdAt as Timestamp | null) ?? null,
            updatedAt: (d.updatedAt as Timestamp | null) ?? null,
          });
        } else {
          setSiteConfig(null);
        }
        markLoaded();
      },
      handleErr
    );

    const unsubAnnouncements = onSnapshot(
      query(
        collection(db, COLLECTIONS.announcements),
        where('isPublic', '==', true),
        limit(30)
      ),
      (snap) => {
        const list: AnnouncementRecord[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (typeof d.title !== 'string' || typeof d.message !== 'string') return;
          list.push({
            id: docSnap.id,
            isPublic: true,
            title: d.title,
            message: d.message,
            tone: d.tone === 'important' || d.tone === 'warning' ? d.tone : 'info',
            active: Boolean(d.active),
            pinned: Boolean(d.pinned),
            imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : '',
            updatedBy: typeof d.updatedBy === 'string' ? d.updatedBy : '',
            createdAt: (d.createdAt as Timestamp | null) ?? null,
            updatedAt: (d.updatedAt as Timestamp | null) ?? null,
          });
        });
        list.sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          const at = a.updatedAt && typeof a.updatedAt.toMillis === 'function' ? a.updatedAt.toMillis() : 0;
          const bt = b.updatedAt && typeof b.updatedAt.toMillis === 'function' ? b.updatedAt.toMillis() : 0;
          return bt - at;
        });
        setAnnouncements(list);
        markLoaded();
      },
      handleErr
    );

    const unsubModules = onSnapshot(
      query(
        collection(db, COLLECTIONS.customModules),
        where('isPublic', '==', true),
        limit(40)
      ),
      (snap) => {
        const list: CustomModuleRecord[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (typeof d.title !== 'string' || typeof d.shortTitle !== 'string') return;
          const group: ModuleGroupId =
            d.group === 'core' || d.group === 'hardware' || d.group === 'operations'
              ? d.group
              : 'operations';
          list.push({
            id: docSnap.id,
            isPublic: true,
            number: Number.isInteger(d.number) ? d.number : 99,
            group,
            shortTitle: d.shortTitle,
            title: d.title,
            subtitle: typeof d.subtitle === 'string' ? d.subtitle : '',
            summary: typeof d.summary === 'string' ? d.summary : '',
            readTime: typeof d.readTime === 'string' ? d.readTime : '5 min',
            sourceNote: typeof d.sourceNote === 'string' ? d.sourceNote : 'Admin Curriculum',
            keywords: typeof d.keywords === 'string' ? d.keywords : '',
            plainExplanation: typeof d.plainExplanation === 'string' ? d.plainExplanation : '',
            analogy: typeof d.analogy === 'string' ? d.analogy : '',
            keyPoints: Array.isArray(d.keyPoints)
              ? d.keyPoints.filter((x): x is string => typeof x === 'string').slice(0, 3)
              : [],
            figureSrc: typeof d.figureSrc === 'string' ? d.figureSrc : '',
            figureCaption: typeof d.figureCaption === 'string' ? d.figureCaption : '',
            bodyContent: typeof d.bodyContent === 'string' ? d.bodyContent : '',
            bulletList: Array.isArray(d.bulletList)
              ? d.bulletList.filter((x): x is string => typeof x === 'string').slice(0, 12)
              : [],
            calloutTitle: typeof d.calloutTitle === 'string' ? d.calloutTitle : '',
            calloutBody: typeof d.calloutBody === 'string' ? d.calloutBody : '',
            published: d.published !== false,
            updatedBy: typeof d.updatedBy === 'string' ? d.updatedBy : '',
            createdAt: (d.createdAt as Timestamp | null) ?? null,
            updatedAt: (d.updatedAt as Timestamp | null) ?? null,
          });
        });
        list.sort((a, b) => a.number - b.number || a.title.localeCompare(b.title));
        setCustomModules(list);
        markLoaded();
      },
      handleErr
    );

    const unsubQuestions = onSnapshot(
      query(
        collection(db, COLLECTIONS.customQuestions),
        where('isPublic', '==', true),
        limit(200)
      ),
      (snap) => {
        const list: CustomQuestionRecord[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (
            typeof d.moduleId !== 'string' ||
            typeof d.question !== 'string' ||
            !Array.isArray(d.options) ||
            d.options.length !== 4
          ) {
            return;
          }
          const opts = d.options.map((o) => (typeof o === 'string' ? o : '')) as [
            string,
            string,
            string,
            string,
          ];
          list.push({
            id: docSnap.id,
            isPublic: true,
            moduleId: d.moduleId,
            topic: typeof d.topic === 'string' ? d.topic : 'General',
            question: d.question,
            options: opts,
            correctIndex:
              Number.isInteger(d.correctIndex) && d.correctIndex >= 0 && d.correctIndex <= 3
                ? d.correctIndex
                : 0,
            explanation: typeof d.explanation === 'string' ? d.explanation : '',
            updatedBy: typeof d.updatedBy === 'string' ? d.updatedBy : '',
            createdAt: (d.createdAt as Timestamp | null) ?? null,
            updatedAt: (d.updatedAt as Timestamp | null) ?? null,
          });
        });
        list.sort((a, b) => a.moduleId.localeCompare(b.moduleId) || a.topic.localeCompare(b.topic));
        setCustomQuestions(list);
        markLoaded();
      },
      handleErr
    );

    const unsubNotes = onSnapshot(
      query(
        collection(db, COLLECTIONS.studyNotes),
        where('isPublic', '==', true),
        limit(80)
      ),
      (snap) => {
        const list: StudyNoteRecord[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (typeof d.title !== 'string' || typeof d.plainSummary !== 'string') return;
          list.push({
            id: docSnap.id,
            isPublic: true,
            category: typeof d.category === 'string' ? d.category : 'General',
            title: d.title,
            subtitle: typeof d.subtitle === 'string' ? d.subtitle : '',
            plainSummary: d.plainSummary,
            analogy: typeof d.analogy === 'string' ? d.analogy : '',
            takeaways: Array.isArray(d.takeaways)
              ? d.takeaways.filter((x): x is string => typeof x === 'string').slice(0, 8)
              : [],
            flow: Array.isArray(d.flow)
              ? d.flow.filter((x): x is string => typeof x === 'string').slice(0, 8)
              : [],
            updatedBy: typeof d.updatedBy === 'string' ? d.updatedBy : '',
            createdAt: (d.createdAt as Timestamp | null) ?? null,
            updatedAt: (d.updatedAt as Timestamp | null) ?? null,
          });
        });
        list.sort((a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title));
        setStudyNotes(list);
        markLoaded();
      },
      handleErr
    );

    return () => {
      unsubConfig();
      unsubAnnouncements();
      unsubModules();
      unsubQuestions();
      unsubNotes();
    };
  }, []);

  return {
    siteConfig,
    announcements,
    customModules,
    customQuestions,
    studyNotes,
    isAdmin,
    isSuperAdmin,
    roleChecking,
    cmsLoaded,
    cmsError,
  };
}
