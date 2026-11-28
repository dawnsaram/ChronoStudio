import { Project, TrackColor } from '../types/timeline';

export const TRACK_COLOR_PRESETS: { label: string; color: TrackColor }[] = [
  {
    label: '로열 블루',
    color: { accent: '#2563EB', pastel: '#EFF6FF', darkPastel: 'rgba(37, 99, 235, 0.14)' },
  },
  {
    label: '크림슨 레드',
    color: { accent: '#DC2626', pastel: '#FEF2F2', darkPastel: 'rgba(220, 38, 38, 0.14)' },
  },
  {
    label: '에메랄드 그린',
    color: { accent: '#059669', pastel: '#ECFDF5', darkPastel: 'rgba(5, 150, 105, 0.14)' },
  },
  {
    label: '앰버 골드',
    color: { accent: '#D97706', pastel: '#FFFBEB', darkPastel: 'rgba(217, 119, 6, 0.14)' },
  },
  {
    label: '바이올렛',
    color: { accent: '#7C3AED', pastel: '#F5F3FF', darkPastel: 'rgba(124, 58, 237, 0.14)' },
  },
  {
    label: '로즈 핑크',
    color: { accent: '#E11D48', pastel: '#FFF1F2', darkPastel: 'rgba(225, 29, 72, 0.14)' },
  },
  {
    label: '티얼',
    color: { accent: '#0D9488', pastel: '#F0FDFA', darkPastel: 'rgba(13, 148, 136, 0.14)' },
  },
];

export function createTrackColorFromHex(hex: string): TrackColor {
  const normalized = hex.replace('#', '');
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((c) => c + c)
          .join('')
      : normalized.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 37;
  const g = parseInt(full.slice(2, 4), 16) || 99;
  const b = parseInt(full.slice(4, 6), 16) || 235;
  return {
    accent: `#${full.toUpperCase()}`,
    pastel: `rgba(${r}, ${g}, ${b}, 0.08)`,
    darkPastel: `rgba(${r}, ${g}, ${b}, 0.15)`,
  };
}

export const DEFAULT_TAG_SUGGESTIONS = [
  '정치',
  '전쟁',
  '외교',
  '경제',
  '문화',
  '사상',
  '개혁',
  '혁명',
  '과학',
];

export function createEastAsiaModernTemplate(): Project {
  const now = new Date().toISOString();
  return {
    id: 'template-east-asia-modern',
    title: '동아시아 근세~근현대사 (1500~1900)',
    description:
      '16세기부터 19세기 말까지 한국·중국·일본·유럽의 핵심 사건을 동시대 맥락으로 비교하는 기본 학습 템플릿입니다.',
    createdAt: now,
    updatedAt: now,
    tracks: [
      {
        id: 'track-korea',
        name: '한국',
        color: TRACK_COLOR_PRESETS[0].color,
        isVisible: true,
        order: 0,
      },
      {
        id: 'track-china',
        name: '중국',
        color: TRACK_COLOR_PRESETS[1].color,
        isVisible: true,
        order: 1,
      },
      {
        id: 'track-japan',
        name: '일본',
        color: TRACK_COLOR_PRESETS[2].color,
        isVisible: true,
        order: 2,
      },
      {
        id: 'track-europe',
        name: '유럽',
        color: TRACK_COLOR_PRESETS[4].color,
        isVisible: true,
        order: 3,
      },
    ],
    events: [
      // 한국 (5)
      {
        id: 'ev-kr-1592',
        trackId: 'track-korea',
        title: '임진왜란 발발',
        startYear: 1592,
        endYear: 1598,
        summary:
          '도요토미 히데요시의 조선 침략으로 시작된 7년 전쟁. 이순신 수군의 활약과 의병, 명나라 원군의 참전으로 동아시아 국제 질서가 크게 재편되었다.',
        tags: ['전쟁', '외교'],
        location: { name: '부산포 (부산)', lat: 35.1028, lng: 129.0403 },
        needsReview: true,
      },
      {
        id: 'ev-kr-1636',
        trackId: 'track-korea',
        title: '병자호란과 삼전도의 굴욕',
        startYear: 1636,
        endYear: 1637,
        summary:
          '청 태종의 침입으로 인조가 남한산성에서 항전하다 결국 삼전도에서 항복하며 조선은 청과 군신 관계를 맺게 되었다.',
        tags: ['전쟁', '외교'],
        location: { name: '남한산성 (광주)', lat: 37.4789, lng: 127.1815 },
        needsReview: false,
      },
      {
        id: 'ev-kr-1776',
        trackId: 'track-korea',
        title: '정조 즉위와 규장각 설치',
        startYear: 1776,
        summary:
          '정조가 즉위하여 탕평책을 강화하고 왕실 도서관이자 학술·정책 연구 기관인 규장각을 설치하며 조선 후기 문예 부흥을 이끌었다.',
        tags: ['정치', '문화', '개혁'],
        location: { name: '창덕궁 (한양)', lat: 37.5794, lng: 126.991 },
        needsReview: false,
      },
      {
        id: 'ev-kr-1876',
        trackId: 'track-korea',
        title: '강화도 조약 체결',
        startYear: 1876,
        summary:
          '운요호 사건을 계기로 조선과 일본이 체결한 최초의 근대적 불평등 조약. 부산·원산·인천 개항과 영사재판권 인정이 포함되었다.',
        tags: ['외교', '정치'],
        location: { name: '강화도', lat: 37.7465, lng: 126.488 },
        needsReview: true,
      },
      {
        id: 'ev-kr-1894',
        trackId: 'track-korea',
        title: '동학 농민 운동 및 갑오개혁',
        startYear: 1894,
        summary:
          '반봉건·반외세를 내건 동학 농민군이 봉기하였고, 청일 전쟁의 도화선이 됨과 동시에 신분제 폐지 등 근대적 갑오개혁이 추진되었다.',
        tags: ['혁명', '개혁', '전쟁'],
        location: { name: '전주', lat: 35.8242, lng: 127.148 },
        needsReview: false,
      },

      // 중국 (5)
      {
        id: 'ev-cn-1581',
        trackId: 'track-china',
        title: '명나라 일조편법 전국 시행',
        startYear: 1581,
        summary:
          '장거정의 개혁으로 토지세와 인두세를 통합하여 은(銀)으로 납부하게 한 세제 개혁. 동아시아 은 유통 확대에 큰 영향을 미쳤다.',
        tags: ['경제', '개혁'],
        location: { name: '베이징 (북경)', lat: 39.9042, lng: 116.4074 },
        needsReview: false,
      },
      {
        id: 'ev-cn-1644',
        trackId: 'track-china',
        title: '명나라 멸망과 청의 베이징 입성',
        startYear: 1644,
        summary:
          '이자성의 농민 반란으로 명나라가 무너지고, 오삼계의 협력을 얻은 만주족 청나라가 산해관을 넘어 중원을 장악하였다.',
        tags: ['정치', '전쟁'],
        location: { name: '자금성 (베이징)', lat: 39.9163, lng: 116.3972 },
        needsReview: true,
      },
      {
        id: 'ev-cn-1689',
        trackId: 'track-china',
        title: '네르친스크 조약 체결',
        startYear: 1689,
        summary:
          '청나라 강희제와 러시아 제국이 대등한 입장에서 국경을 확정한 중국 최초의 근대적 국제 조약.',
        tags: ['외교'],
        location: { name: '네르친스크', lat: 51.9794, lng: 116.5861 },
        needsReview: false,
      },
      {
        id: 'ev-cn-1840',
        trackId: 'track-china',
        title: '제1차 아편 전쟁과 난징 조약',
        startYear: 1840,
        endYear: 1842,
        summary:
          '임칙서의 아편 몰수를 빌미로 영국이 침공하여 청이 패배하였다. 난징 조약으로 홍콩 할양과 5개 항구 개항이 이루어졌다.',
        tags: ['전쟁', '외교', '경제'],
        location: { name: '난징 (남경)', lat: 32.0603, lng: 118.7969 },
        needsReview: true,
      },
      {
        id: 'ev-cn-1851',
        trackId: 'track-china',
        title: '태평천국 운동 발발',
        startYear: 1851,
        endYear: 1864,
        summary:
          '홍수전이 배상제회를 이끌고 멸만흥한과 토지 균분을 내세우며 일으킨 대규모 농민 반란으로, 청 왕조의 기반을 크게 약화시켰다.',
        tags: ['혁명', '전쟁'],
        location: { name: '광시 (금전촌)', lat: 23.5955, lng: 110.072 },
        needsReview: false,
      },

      // 일본 (5)
      {
        id: 'ev-jp-1600',
        trackId: 'track-japan',
        title: '세키가하라 전투와 에도 막부 성립',
        startYear: 1600,
        endYear: 1603,
        summary:
          '도쿠가와 이에야스가 세키가하라 전투에서 승리한 뒤 1603년 정이대장군에 임명되며 약 260년간 이어진 에도 막부를 열었다.',
        tags: ['전쟁', '정치'],
        location: { name: '에도 (도쿄)', lat: 35.6762, lng: 139.6503 },
        needsReview: false,
      },
      {
        id: 'ev-jp-1639',
        trackId: 'track-japan',
        title: '에도 막부 쇄국 정책 완성',
        startYear: 1639,
        summary:
          '시마바라의 난 이후 포르투갈 선박의 내항을 금지하고 나가사키 데지마를 통한 네덜란드·청과의 제한적 교역만 허용하였다.',
        tags: ['외교', '정치'],
        location: { name: '데지마 (나가사키)', lat: 32.7435, lng: 129.873 },
        needsReview: false,
      },
      {
        id: 'ev-jp-1853',
        trackId: 'track-japan',
        title: '페리 제독의 흑선 내항',
        startYear: 1853,
        summary:
          '미국 동인도 함대 사령관 페리가 군함을 이끌고 우라가에 출현하여 개항을 요구했고, 이듬해 미일 화친 조약으로 쇄국이 막을 내렸다.',
        tags: ['외교'],
        location: { name: '우라가 (요코스카)', lat: 35.2458, lng: 139.7186 },
        needsReview: true,
      },
      {
        id: 'ev-jp-1868',
        trackId: 'track-japan',
        title: '메이지 유신 단행',
        startYear: 1868,
        summary:
          '대정봉환 이후 천황 중심의 신정부가 수립되어 폐번치현, 징병제, 식산흥업 등 전방위적 서구화·근대화 개혁을 추진하였다.',
        tags: ['개혁', '정치', '경제'],
        location: { name: '교토', lat: 35.0116, lng: 135.7681 },
        needsReview: false,
      },
      {
        id: 'ev-jp-1889',
        trackId: 'track-japan',
        title: '대일본 제국 헌법 발포',
        startYear: 1889,
        summary:
          '프로이센 헌법을 모델로 천황 주권을 명문화한 아시아 최초의 근대적 성문 헌법이 공포되며 입헌군주제 체제가 정비되었다.',
        tags: ['정치', '개혁'],
        location: { name: '도쿄', lat: 35.6852, lng: 139.7528 },
        needsReview: false,
      },

      // 유럽 (5)
      {
        id: 'ev-eu-1517',
        trackId: 'track-europe',
        title: '루터의 95개조 반박문과 종교개혁',
        startYear: 1517,
        summary:
          '마르틴 루터가 면벌부 판매를 비판하며 비텐베르크에서 발표한 반박문이 유럽 전역의 종교개혁과 개신교 형성으로 확산되었다.',
        tags: ['사상', '문화'],
        location: { name: '비텐베르크', lat: 51.8661, lng: 12.6497 },
        needsReview: false,
      },
      {
        id: 'ev-eu-1648',
        trackId: 'track-europe',
        title: '베스트팔렌 조약 체결',
        startYear: 1648,
        summary:
          '30년 전쟁을 종결짓고 각국의 주권 평등과 영토 불가침 원칙을 확립하여 근대 국제 관계 체제의 토대를 마련하였다.',
        tags: ['외교', '전쟁', '정치'],
        location: { name: '뮌스터', lat: 51.9607, lng: 7.6261 },
        needsReview: true,
      },
      {
        id: 'ev-eu-1760',
        trackId: 'track-europe',
        title: '영국 산업 혁명 시작',
        startYear: 1760,
        endYear: 1830,
        summary:
          '면직물 공업의 기계화와 제임스 와트의 증기기관 개량으로 공장제 기계 공업이 확산되며 인류 생산력과 사회 구조가 급변하였다.',
        tags: ['경제', '과학'],
        location: { name: '맨체스터', lat: 53.4808, lng: -2.2426 },
        needsReview: false,
      },
      {
        id: 'ev-eu-1789',
        trackId: 'track-europe',
        title: '프랑스 혁명 발발',
        startYear: 1789,
        summary:
          '바스티유 감옥 습격과 인간과 시민의 권리 선언 발표로 구체제가 붕괴하고 자유·평등·국민주권 이념이 유럽 전역에 퍼졌다.',
        tags: ['혁명', '정치', '사상'],
        location: { name: '파리', lat: 48.8566, lng: 2.3522 },
        needsReview: false,
      },
      {
        id: 'ev-eu-1815',
        trackId: 'track-europe',
        title: '빈 회의와 빈 체제 성립',
        startYear: 1815,
        summary:
          '나폴레옹 몰락 이후 유럽 열강이 빈에 모여 혁명 이전의 정통주의와 세력 균형을 복원하려 한 보수적 국제 질서.',
        tags: ['외교', '정치'],
        location: { name: '빈 (비엔나)', lat: 48.2082, lng: 16.3738 },
        needsReview: false,
      },
    ],
    relations: [
      {
        id: 'rel-imjin-edo',
        fromEventId: 'ev-kr-1592',
        toEventId: 'ev-jp-1600',
        label: '전후 정권 교체',
      },
      {
        id: 'rel-perry-meiji',
        fromEventId: 'ev-jp-1853',
        toEventId: 'ev-jp-1868',
        label: '개항 충격',
      },
      {
        id: 'rel-french-vienna',
        fromEventId: 'ev-eu-1789',
        toEventId: 'ev-eu-1815',
        label: '보수 반동',
      },
    ],
  };
}

export function createEmptyProject(title = '새 역사 연표'): Project {
  const now = new Date().toISOString();
  const id = `proj-${Date.now()}`;
  return {
    id,
    title,
    description: '새로 만든 연표 프로젝트입니다.',
    createdAt: now,
    updatedAt: now,
    tracks: [
      {
        id: `track-${Date.now()}-1`,
        name: '한국',
        color: TRACK_COLOR_PRESETS[0].color,
        isVisible: true,
        order: 0,
      },
      {
        id: `track-${Date.now()}-2`,
        name: '세계사',
        color: TRACK_COLOR_PRESETS[4].color,
        isVisible: true,
        order: 1,
      },
    ],
    events: [],
  };
}
