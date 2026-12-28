// The optional last field connects a standard choice to an existing question.
export default {
 chapterId:'s01.ch02',
 scenes:[
  ['s01.ch02.role','Вечер','У доски','Ответить преподавателю','s01.ch02.ep01',
   'На доске преподаватель',1,{type:'choice',questionId:'s01.ch02.q01'}]
 ],
 minimum:1, required:[], reviewDays:[],
 exam:[
  ['Курьер снова сел на велосипед и поехал. В какой роли он теперь?',
   'Водитель','Пешеход','Пассажир','Теперь курьер сам управляет велосипедом.','1.2','s01.ch02.role']
 ],
 later:[]
}
