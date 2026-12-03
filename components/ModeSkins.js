const makeSkin = (key, options = {}) => {
  const assetKey = options.assetKey || key;
  return {
    key,
    className: options.className || `skin-${key}`,
    background: `/skins/${options.backgroundKey || assetKey}/background.webp`,
    bgm: options.bgm || null,
    failStamp: '/skins/default/fail.webp',
    // 모든 모드에서 힌트박스 이미지 1종 공통 사용
    hints: Array(5).fill(`/skins/${assetKey}/hint.webp`),
    answers: Array.from({ length: 4 }, (_, i) =>
      `/skins/${assetKey}/${assetKey === 'default' ? `answer${i + 1}` : 'answer'}.webp`
    ),
    answerSelected: `/skins/${assetKey}/answer_selected.webp`,
    // 기존 소비 코드와의 호환성을 위한 동일 이미지 배열
    answerSelectedList: assetKey === 'default' ? null :
      Array(4).fill(`/skins/${assetKey}/answer_selected.webp`),
    buttons: {
      common: `/skins/${assetKey}/btn.webp`,
      nextHint: `/skins/${assetKey}/${assetKey === 'default' ? 'btn_next_hint' : 'btn'}.webp`,
      skip: `/skins/${assetKey}/${assetKey === 'default' ? 'btn_skip' : 'btn'}.webp`,
      skipFill: `/skins/${assetKey}/${assetKey === 'default' ? 'btn_skip_fill' : 'btn_fill'}.webp`,
      nextQuiz: `/skins/${assetKey}/${assetKey === 'romance' ? 'btn_next_quiz' : 'btn'}.webp`,
    },
    colors: {
      headerBg: '#64584a',
      headerBorder: 'none',
      headerBlur: 'none',
      resultTitle: '#8b6b29',
      text: '#222',
      point: '#e8808c',
      buttonText: '#7a0d0d',
      // 힌트 박스
      hintText: '#2b2218',
      hintShadow: 'none',
      hintNumberBg: '#4d2b2f',
      // 정답 버튼
      answerText: '#2b2218',
      answerShadow: 'none',
      movieInfoBg: 'rgba(8, 20, 30, 0.96)',
      movieInfoBorder: '1px solid rgba(0, 217, 245, 0.65)',
      movieInfoGlow: '0 0 10px rgba(0, 217, 245, 0.18)',
      movieInfoText: '#E8F3F7',
      // 다음 힌트 버튼
      nextHintText: '#1a1814',
      nextHintShadow: 'none',
      // 결과 화면 기본 색상
      resultName: '#1a1814',
      resultTotalScore: '#ff6b7a',
      resultCardBg: '#f8f3e7',
      resultCardBorder: '1.5px solid #d9c7a5',
      resultCardGlow: '0 4px 12px rgba(80,60,30,.10)',
      resultCardText: '#2b2218',
      resultMovieTitle: '#1a1814',
      resultFailText: '#c0bbb4',
      resultScoreText: '#d42c3f',
      resultScoreFail: '#c7b9b9',
      resultButtonText: '#2b2218',
      ...options.colors,
    },
  };
};

// 기간 모드: 배경과 컬러는 개별 관리, 버튼과 힌트는 default 공유
const makePeriodSkin = (key, backgroundKey, colors = {}) => makeSkin(key, {
  assetKey: 'default',
  backgroundKey,
  className: 'skin-default',
  colors: {
    headerBg: 'rgba(15, 18, 35, 0.92)',
    headerBorder: '1px solid rgba(255,255,255,.25)',
    headerBlur: 'blur(8px)',
    point: '#FFFFFF',
    resultTitle: '#FFFFFF',
    resultTitleShadow: '0 2px 4px rgba(0,0,0,.95)',
    reportText: '#FFFFFF',
    reportShadow: '0 2px 4px rgba(0,0,0,.95)',
    failMessageText: '#FFFFFF',
    failMessageShadow: '0 2px 4px rgba(0,0,0,.95)',
    resultName: '#FFFFFF',
    resultNameShadow: '0 2px 4px rgba(0,0,0,.95)',
    resultTotalScore: '#FFFFFF',
    resultTotalScoreShadow: '0 2px 4px rgba(0,0,0,.95)',
    ...colors,
  },
});

export const MODE_SKINS = {
  default: makeSkin('default', {
    className: 'skin-default',
  }),

  '2020s': makePeriodSkin('2020s', '2020s', {
    headerBg: 'rgba(15, 18, 35, 0.92)',
    point: '#FF8E9E',
    resultTotalScore: '#FFB0BC',
    headerBorder: '1px solid rgba(140,160,255,.25)',
  }),

  '2010s': makePeriodSkin('2010s', '2010s', {
    headerBg: 'rgba(38, 19, 10, 0.95)',
    headerBorder: '1px solid rgba(255,190,110,.35)',

    point: '#FFD29A',

    resultTitle: '#FFFFFF',
    resultTitleShadow: '0 2px 4px rgba(0,0,0,.95)',

    reportText: '#FFFFFF',
    reportShadow: '0 2px 4px rgba(0,0,0,.95)',

    failMessageText: '#FFF4E5',
    failMessageShadow: '0 2px 4px rgba(0,0,0,.95)',

    resultName: '#FFFFFF',
    resultNameShadow: '0 2px 4px rgba(0,0,0,.95)',

    resultTotalScore: '#FFD29A',
    resultTotalScoreShadow: '0 2px 4px rgba(0,0,0,.95)',
}),

  '2000s': makePeriodSkin('2000s', '2000s', {
    headerBg: 'rgba(10, 29, 40, 0.95)',
    headerBorder: '1px solid rgba(130,190,220,.35)',

    point: '#A8DFFF',

    resultTitle: '#FFFFFF',
    resultTitleShadow: '0 2px 4px rgba(0,0,0,.95)',

    reportText: '#E0F2FF',
    reportShadow: '0 2px 4px rgba(0,0,0,.95)',

    failMessageText: '#E0F2FF',
    failMessageShadow: '0 2px 4px rgba(0,0,0,.95)',

    resultName: '#FFFFFF',
    resultNameShadow: '0 2px 4px rgba(0,0,0,.95)',

    resultTotalScore: '#A8DFFF',
    resultTotalScoreShadow: '0 2px 4px rgba(0,0,0,.95)',
}),

  '1990s': makePeriodSkin('1990s', '1990s', {
    headerBg: 'rgba(35, 27, 32, 0.95)',
    headerBorder: '1px solid rgba(255,120,170,.35)',

    resultTitle: '#FFFFFF',
    resultTitleShadow: '0 2px 4px rgba(0,0,0,.95)',

    reportText: '#FFFFFF',
    reportShadow: '0 2px 4px rgba(0,0,0,.95)',

    failMessageText: '#FFFFFF',
    failMessageShadow: '0 2px 4px rgba(0,0,0,.95)',
}),

  'old': makePeriodSkin('old', 'classic', {
    point: '#FFE0A3',

    resultTitle: '#FFF8E7',

    resultTitleShadow: '0 2px 4px rgba(0,0,0,.95)',

    reportText: '#FFFFFF',

    reportShadow: '0 2px 4px rgba(0,0,0,.95)',

    failMessageText: '#FFF8E7',

    failMessageShadow: '0 2px 4px rgba(0,0,0,.95)',

    resultName: '#FFFFFF',

    resultNameShadow: '0 2px 4px rgba(0,0,0,.95)',

    resultTotalScore: '#FFE0A3',

    resultTotalScoreShadow: '0 2px 4px rgba(0,0,0,.95)',
  }),

  'all': makePeriodSkin('all', 'all', {
    headerBg: 'rgba(25, 25, 25, 0.95)',
    headerBorder: '1px solid rgba(255,210,0,.35)',

    resultTitle: '#FFFFFF',
    resultTitleShadow: '0 1px 4px rgba(0,0,0,1)',

    reportText: '#202020',
    reportShadow: 'none',

    failMessageText: '#FFFFFF',
    failMessageShadow: '0 1px 4px rgba(0,0,0,1)',
}),
  // 로맨틱 아일랜드
  romance: makeSkin('romance', {
    assetKey: 'romance',
    className: 'skin-romance',

    colors: {
      headerBg: '#79536B',
      headerBorder: '1px solid #D8A6C0',
      headerBlur: 'blur(8px)',

      text: '#49354D',
      point: '#FFE0A3',

      // 힌트 박스
      hintText: '#38234F',
      hintShadow: 'none',
      hintNumberBg: '#7950A5',

      // 정답 박스
      answerText: '#59401B',
      answerShadow: 'none',

      // 버튼
      buttonText: '#183E65',
      buttonShadow: 'none',
      nextHintText: '#183E65',
      nextHintShadow: 'none',
      nextQuizText: '#783B18',
      nextQuizShadow: 'none',

      // 신고 및 오답
      reportText: '#593B58',
      reportShadow: 'none',
      failMessageText: '#593B58',
      failMessageShadow: 'none',

      // 결과 화면
      resultTitle: '#793C60',
      resultName: '#49354D',
      resultTotalScore: '#C33E69',
      resultCardBg: '#FFF5ED',
      resultCardBorder: '1px solid #D8A6C0',
      resultCardGlow: '0 4px 12px rgba(100,50,80,.15)',
      resultCardText: '#49354D',
      resultMovieTitle: '#49354D',
      resultFailText: '#998C95',
      resultScoreText: '#C33E69',
      resultScoreFail: '#998C95',
      resultButtonText: '#49354D',
      rankingButtonText: '#49354D',

      // 영화 상세 정보
      movieInfoBg: 'rgba(255,245,237,.97)',
      movieInfoBorder: '1px solid #D8A6C0',
      movieInfoGlow: '0 4px 12px rgba(100,50,80,.15)',
      movieInfoText: '#49354D',
    },
  }),

    // 액션 클럽
  action: makeSkin('action', {
    assetKey: 'action',
    className: 'skin-action',

    colors: {
      headerBg: '#302B24',
      headerBorder: '1px solid #796044',
      headerBlur: 'none',

      text: '#F5E8D0',
      point: '#FFC247',

      // 힌트 박스
      hintText: '#100D09',
      hintShadow: '0 1px 1px rgba(255,235,190,.5)',
      hintNumberBg: '#69452C',

      // 정답 박스
      answerText: '#38230F',
      answerShadow: 'none',

      // 기능 버튼
      buttonText: '#252525',
      buttonShadow: 'none',
      nextHintText: '#252525',
      nextHintShadow: 'none',
      nextQuizText: '#252525',
      nextQuizShadow: 'none',

      // 신고 및 오답
      reportText: '#FFF0D5',
      reportShadow: '0 1px 3px rgba(0,0,0,.8)',
      failMessageText: '#FFF0D5',
      failMessageShadow: 'none',

      // 결과 화면
      resultTitle: '#FFC247',
      resultName: '#FFF0D5',
      resultTotalScore: '#FFB52E',
      resultCardBg: '#302B24',
      resultCardBorder: '1px solid #796044',
      resultCardGlow: '0 4px 12px rgba(0,0,0,.25)',
      resultCardText: '#F5E8D0',
      resultMovieTitle: '#F5E8D0',
      resultFailText: '#A89B89',
      resultScoreText: '#FFC247',
      resultScoreFail: '#A89B89',
      resultButtonText: '#252525',
      rankingButtonText: '#252525',

      // 영화 상세 정보
      movieInfoBg: 'rgba(40,34,27,.96)',
      movieInfoBorder: '1px solid #796044',
      movieInfoGlow: '0 4px 12px rgba(0,0,0,.25)',
      movieInfoText: '#F5E8D0',
    },
  }),

    // 코미디 중독
  comedy: makeSkin('comedy', {
    assetKey: 'comedy',
    className: 'skin-comedy',

    colors: {
      headerBg: '#59143F',
      headerBorder: '1px solid #D97732',
      headerBlur: 'none',

      text: '#FFF5D6',
      point: '#FFDF55',

      // 힌트 박스
      hintText: '#32152B',
      hintShadow: 'none',
      hintNumberBg: '#A32168',

      // 정답 박스
      answerText: '#32152B',
      answerShadow: 'none',

      // 기능 버튼
      buttonText: '#32152B',
      buttonShadow: 'none',
      nextHintText: '#32152B',
      nextHintShadow: 'none',
      nextQuizText: '#32152B',
      nextQuizShadow: 'none',

      // 신고 및 오답
      reportText: '#FFFFFF',
      reportShadow: '0 1px 3px rgba(0,0,0,.5)',
      failMessageText: '#FFF5D6',
      failMessageShadow: 'none',

      // 결과 화면
      resultTitle: '#FFDF55',
      resultName: '#FFFFFF',
      resultTotalScore: '#FFDF55',
      resultCardBg: '#FFF2D6',
      resultCardBorder: '1px solid #E9A044',
      resultCardGlow: '0 4px 12px rgba(0,0,0,.2)',
      resultCardText: '#32152B',
      resultMovieTitle: '#32152B',
      resultFailText: '#A89B89',
      resultScoreText: '#A32168',
      resultScoreFail: '#A89B89',
      resultButtonText: '#32152B',
      rankingButtonText: '#32152B',

      // 영화 상세 정보
      movieInfoBg: 'rgba(255,242,214,.97)',
      movieInfoBorder: '1px solid #E9A044',
      movieInfoGlow: '0 4px 12px rgba(0,0,0,.2)',
      movieInfoText: '#32152B',
    },
  }),

  horror: makeSkin('horror', {
    className: 'skin-horror',
    bgm: 'horror_mode_bgm',
    colors: {
      headerBg: 'rgba(0,0,0,.58)',
      headerBorder: '1px solid rgba(255,0,0,.28)',
      headerBlur: 'blur(8px)',
      text: '#fff',
      point: '#ff3232',
      buttonText: '#7a0d0d',
      hintText: '#fff',
      hintShadow: '0 2px 4px rgba(0,0,0,.8)',
      hintNumberBg: '#7b0000',
      answerText: '#fff',
      answerShadow: '0 2px 4px rgba(0,0,0,.85)',
      nextHintText: '#7a0d0d',
      nextHintShadow: '0 1px 0 rgba(255,255,255,.45)',
      // 결과 화면 - 호러
      resultName: '#ffffff',
      resultTotalScore: '#bd2121',
      resultCardBg: 'rgba(0, 0, 0, 0.88)',
      resultCardBorder: '1px solid rgba(150,20,20,.35)',
      resultCardGlow: '0 8px 24px rgba(0,0,0,.35)',
      resultCardText: '#f2f2f2',
      resultMovieTitle: '#FFFFFF',
      resultFailText: '#c0bbb4',
      resultScoreText: '#d42c3f',
      resultScoreFail: '#c7b9b9',
      resultButtonText: '#7a0d0d',
    },
  }),


  // SF
  sf: makeSkin('sf', {
  assetKey: 'SFaction',
  className: 'skin-scifi',

  colors: {
    headerBg: 'rgba(5,15,25,.92)',
    headerBorder: '1px solid rgba(0,217,245,.35)',
    headerBlur: 'blur(8px)',
    resultTitle: '#00E5FF',
    text: '#FFFFFF',
    point: '#00D9F5',
    buttonText: '#39FF14',
    hintText: '#FFFFFF',
    hintShadow: '0 2px 6px rgba(0,0,0,.95)',
    hintNumberBg: '#073c45',
    answerText: '#FFFFFF',
    answerShadow: '0 2px 4px rgba(0,0,0,.85)',
    nextHintText: '#FFFFFF',
    nextHintShadow: '0 2px 4px rgba(0,0,0,.8)',
    // 결과 화면 - SF
    resultName: '#FFFFFF',
    resultTotalScore: '#00E5FF',
    resultCardBg: 'rgba(5,15,25,.92)',
    resultCardBorder: '1px solid rgba(0,217,245,.65)',
    resultCardGlow: '0 0 12px rgba(0,217,245,.20)',
    resultCardText: '#F2FAFF',
    resultMovieTitle: '#FFFFFF',
    resultFailText: '#94A3B8',
    resultScoreText: '#00E5FF',
    resultScoreFail: '#94A3B8',
    resultButtonText: '#39FF14',
    reportText: '#00D9F5',
    reportShadow: '0 2px 5px rgba(0,0,0,.95)',

      },

}),
    // 한국영화
    kr: makeSkin('kr', {
      assetKey: 'korea',
      className: 'skin-korea',

      colors: {
        headerBg: 'rgba(33, 19, 47, 0.92)',

        headerBorder: '1px solid rgba(166,139,96,.45)',

        headerBlur: 'blur(8px)',

        text: '#2b2218',

        point: '#FFD580',
        buttonText: '#2b2218',
        hintText: '#2b2218',
        hintShadow: 'none',
        hintNumberBg: '#75452D',
        answerText: '#2b2218',
        answerShadow: 'none',
        nextHintText: '#2b2218',
        nextHintShadow: 'none',
        reportText: '#FFFFFF',
        reportShadow: '0 2px 5px rgba(0,0,0,.95)',
        resultName: '#FFF1D6',
        resultNameShadow: '0 2px 2px rgba(0,0,0,.85)',
        resultTitle: '#FFF3D6',
        resultTitleShadow: '0 2px 4px rgba(0,0,0,.95), 0 0 8px rgba(0,0,0,.65)',
        resultTotalScore: '#FFD580',
        resultTotalScoreShadow: '0 2px 2px rgba(0,0,0,.85)',
        resultCardBg: '#f3e2c4',
        resultCardBorder: '1.5px solid #a98253',
        resultCardGlow: '0 4px 12px rgba(60,35,15,.18)',
        resultCardText: '#2b2218',
        resultMovieTitle: '#2b2218',
        resultFailText: '#8a7867',
        resultScoreText: '#9E3528',
        resultScoreFail: '#a89785',
        resultRankingButtonText: '#2b2218',
        resultButtonText: '#2b2218',
        movieInfoBg: 'rgba(243, 226, 196, 0.97)',
        movieInfoBorder: '1.5px solid #a98253',
        movieInfoGlow: '0 4px 12px rgba(60,35,15,.18)',
        movieInfoText: '#2b2218',
      },
    }),

    // 애니메이션

    anime: makeSkin('anime', {

      assetKey: 'animation',

      className: 'skin-animation',


      colors: {

        headerBg: 'rgba(35, 43, 53, 0.88)',

        headerBorder: '1px solid rgba(185,205,225,.25)',

        headerBlur: 'blur(8px)',

        resultTitle: '#A8D8FF',

        text: '#F5F5F5',

        point: '#A8D8FF',

        buttonText: '#343B48',

        failMessageText: '#FFF5D6',

        failMessageShadow: '0 2px 3px rgba(0,0,0,.95)',

        hintText: '#14161c',

        hintShadow: 'none',

        hintNumberBg: '#607D98',

        answerText: '#343B48',

        answerShadow: 'none',

        nextHintText: '#343B48',

        nextHintShadow: 'none',

        rankingButtonText: '#343B48',

        resultTitle: '#FFFFFF',

        resultTitleShadow: '0 2px 3px rgba(0,0,0,.9)',

        resultName: '#FFFFFF',

        resultTotalScore: '#A8D8FF',

        resultTotalScoreShadow: '0 2px 3px rgba(0,0,0,.9)',

        resultCardBg: 'rgba(245,248,252,.94)',

        resultCardBorder: '1px solid rgba(185,205,225,.65)',

        resultCardGlow: '0 4px 12px rgba(0,0,0,.18)',

        resultCardText: '#343B48',

        resultMovieTitle: '#343B48',

        resultNameShadow: '0 2px 4px rgba(0,0,0,.9)',

        resultFailText: '#8995A5',

        resultScoreText: '#527EA8',

        resultScoreFail: '#A1AAB5',

        resultButtonText: '#343B48',

        reportText: '#FFFFFF',

        reportShadow: '0 2px 3px rgba(0,0,0,.95)',

        movieInfoBg: 'rgba(239, 237, 230, 0.96)',

        movieInfoBorder: '1.5px solid #C5C5BE',

        movieInfoGlow: '0 4px 12px rgba(0,0,0,.18)',

        movieInfoText: '#414655',

      },

    }),

    // 아시아 영화

    hk: makeSkin('hk', {

      assetKey: 'asia',

      className: 'skin-asia',


      colors: {

        headerBg: '#3D1515',

        headerBorder: '1px solid rgba(178,160,105,.35)',

        headerBlur: 'blur(8px)',

        resultTitle: '#F2D58A',

        text: '#F4E8CD',

        failMessageText: '#F4E8CD',

        failMessageShadow: '0 2px 5px rgba(0,0,0,.85)',

        reportText: '#FFF5E5',
        reportShadow: '0 2px 5px rgba(0,0,0,.95)',

        point: '#F2D58A',

        buttonText: '#493622',

        hintText: '#423923',

        hintShadow: 'none',

        hintNumberBg: '#526B37',

        answerText: '#28351E',

        answerShadow: 'none',

        movieInfoBg: 'rgba(248, 235, 207, 0.95)',

        nextHintText: '#463825',

        nextHintShadow: 'none',

        rankingButtonText: '#725230',

        resultMovieTitle: '#FFFFFF',

        resultScoreText: '#FFE2A0',

        resultScoreFail: '#B8B0A0',

        resultName: '#F4E8CD',

        resultTotalScore: '#F2D58A',

        resultCardBg: 'rgba(244,232,205,.95)',

        resultCardBorder: '1px solid #9A8253',

        resultCardGlow: '0 4px 12px rgba(0,0,0,.20)',

        resultCardText: '#423923',

        resultFailText: '#97896E',

        resultButtonText: '#463825',

        movieInfoBg: 'rgba(244,232,205,.97)',

        movieInfoBorder: '1px solid #9A8253',

        movieInfoGlow: '0 4px 12px rgba(0,0,0,.20)',

        movieInfoText: '#423923',

      },

    }),

    // 미스터리 스릴러

    thriller: makeSkin('thriller', {

      assetKey: 'mystery',

      className: 'skin-mystery',


      colors: {

        buttonShadow: '0 2px 3px rgba(0,0,0,.85)',

        headerBg: 'rgba(24, 21, 19, 0.90)',

        headerBorder: '1px solid rgba(160,140,115,.30)',

        headerBlur: 'blur(8px)',

        resultTitle: '#E9B66C',

        text: '#F2E8D8',

        failMessageText: '#F2E8D8',
        failMessageShadow: '0 2px 5px rgba(0,0,0,.95)',

        reportText: '#FFFFFF',
        reportShadow: '0 2px 5px rgba(0,0,0,.95)',

        point: '#E9B66C',

        buttonText: '#F5F1E8',

        hintText: '#3A2B20',

        hintShadow: 'none',

        hintNumberBg: '#66503A',

        answerText: '#F5F1E8',

        answerShadow: '0 1px 2px rgba(0,0,0,.65)',

        nextHintText: '#FFFFFF',

        nextQuizText: '#FFFFFF',

        nextHintShadow: '0 1px 2px rgba(0,0,0,.65)',

        nextQuizShadow: '0 2px 3px rgba(0,0,0,.85)',

        rankingButtonText: '#3A2B20',

        resultName: '#F2E8D8',

        resultNameShadow: '0 2px 5px rgba(0,0,0,.95)',

        resultTotalScore: '#E9B66C',

        resultTotalScoreShadow: '0 2px 5px rgba(0,0,0,.85)',

        resultCardBg: 'rgba(37,32,28,.94)',

        resultCardBorder: '1px solid rgba(180,155,120,.45)',

        resultCardGlow: '0 6px 16px rgba(0,0,0,.30)',

        resultCardText: '#F2E8D8',

        resultMovieTitle: '#F5F1E8',

        resultFailText: '#A89A89',

        resultScoreText: '#E9B66C',

        resultScoreFail: '#8F8478',

        resultButtonText: '#FFFFFF',

        movieInfoBg: 'rgba(37,32,28,.97)',

        movieInfoBorder: '1px solid rgba(180,155,120,.45)',

        movieInfoGlow: '0 6px 16px rgba(0,0,0,.30)',

        movieInfoText: '#F2E8D8',

      },

    }),
  }


export function getModeSkin(modeKey) {
  return MODE_SKINS[modeKey] || MODE_SKINS.default
}