import original from './course-01.mjs';

export const mainChapterId = 's01.ch01';

export const chapters = Object.freeze({
  [mainChapterId]: {
    title:'До субботы',
    file:'chapter-01.json?v=80rc2', simulations:'simulations-01.json?v=65', course:'course-01.mjs',
    storageKey:'vp_app_30', legacyKey:'vp_living_20',
    legacyScenes:[...original.scenes.map(row=>row[0]),'ad','recall','report','kitchen','key'],
    learning:{
      summaryLessons:['s01.ch01.lesson08'],
      questionUnits:{
        's01.ch01.q22':'s01.ch01.lesson01',
        's01.ch01.q23':'s01.ch01.lesson05',
        's01.ch01.q24':'s01.ch01.lesson07'
      },
      transfer:['s01.ch01.q14','s01.ch01.q15'],
      legacyEditions:true
    }
  },
  's01.ch02': {title:'Вечерняя группа', file:'chapter-02-pilot.json', testProfile:'vp_reader_test_2:', course:'course-02-pilot.mjs'},
  's01.ch03': {title:'До первого поворота', file:'chapter-03.json', course:'course-03.mjs',
    localOnly:true, testProfile:'vp_reader_test_3_route_b:'},
  's01.ch04': {title:'Соседняя полоса', file:'chapter-04.json', course:'course-04.mjs',
    localOnly:true, testProfile:'vp_reader_test_4_route_b:'},
  's01.ch05': {title:'Кто первый', file:'chapter-05.json', course:'course-05.mjs',
    localOnly:true, testProfile:'vp_reader_test_5_route_b:'},
  's01.ch06': {title:'Светофор погас', file:'chapter-06.json', course:'course-06.mjs',
    localOnly:true, testProfile:'vp_reader_test_6_route_b:'},
  's01.ch07': {title:'Лишние пять минут', file:'chapter-07.json', course:'course-07.mjs',
    localOnly:true, testProfile:'vp_reader_test_7_route_b:'},
  's01.ch08': {title:'У остановки', file:'chapter-08.json', course:'course-08.mjs',
    localOnly:true, testProfile:'vp_reader_test_8_route_b:'},
  's01.ch09': {title:'На минуту', file:'chapter-09.json', course:'course-09.mjs',
    localOnly:true, testProfile:'vp_reader_test_9_route_b:'},
  's01.ch10': {title:'За городом', file:'chapter-10.json', course:'course-10.mjs',
    localOnly:true, testProfile:'vp_reader_test_10_route_b:'},
  's01.ch11': {title:'После дождя', file:'chapter-11.json', course:'course-11.mjs',
    localOnly:true, testProfile:'vp_reader_test_11_route_b:'},
  's01.ch12': {title:'Чужая машина', file:'chapter-12.json', course:'course-12.mjs',
    localOnly:true, testProfile:'vp_reader_test_12_route_b:'},
  's01.ch13': {title:'Второй комплект', file:'chapter-13.json', course:'course-13.mjs',
    localOnly:true, testProfile:'vp_reader_test_13_route_b:'},
  's01.ch14': {title:'На обочине', file:'chapter-14.json', course:'course-14.mjs',
    localOnly:true, testProfile:'vp_reader_test_14_route_b:'},
  's01.ch15': {title:'Цена ошибки', file:'chapter-15.json', course:'course-15.mjs',
    localOnly:true, testProfile:'vp_reader_test_15_route_b:'},
  's01.ch16': {title:'Самостоятельно', file:'chapter-16.json', course:'course-16.mjs',
    localOnly:true, testProfile:'vp_reader_test_16_route_b:'}
});
