export const states={
 collecting:['Получаем ссылки','Оставь вкладку FACEIT открытой','busy'],
 handed:['Ссылки получены','Можно закрыть FACEIT','ok'],
 capacity:['Сервер занят','Попробуем снова через минуту','clock'],
 disconnected:['Включи автоанализ','Открой настройки матчей FACEIT в Firstpeek','attention','Открыть настройки'],
 unlinked:['FACEIT не подключён','Подключи аккаунт в Firstpeek','attention','Открыть Firstpeek'],
 idle:['Всё синхронизировано','Новых матчей нет','ok'],
 checking:['Проверяем матчи','Ищем новые демо','busy'],
 loading:['Запрашиваем демо','Ждём ответа FACEIT','busy'],
 done:['Всё синхронизировано','Доступные демо загружены','ok'],
 waiting:['Ждём повторной загрузки','Оставь вкладку FACEIT открытой','clock','Открыть FACEIT'],
 off:['Автоанализ выключен','История продолжает обновляться','info'],
 quota:['Лимит анализов исчерпан','Продолжим после обновления лимита','clock'],
 limit:['Синхронизация на паузе','FACEIT временно ограничил загрузки','clock'],
 login:['Войди на сайт FACEIT','Чтобы получать записи матчей','attention','Открыть FACEIT'],
 network:['Не удалось получить демо','Оставь вкладку FACEIT открытой для повторной загрузки','clock','Открыть FACEIT'],
 challenge:['Автоанализ на паузе','Не удалось получить демо. Открой FACEIT и повтори загрузку в Firstpeek.','attention','Открыть FACEIT'],
 offline:['Firstpeek недоступен','Попробуем ещё раз позже','info'],
 error:['Не удалось загрузить матч','Проверь статус в Firstpeek','info'],
 partial:['Некоторые демо недоступны','Подробнее в истории матчей','info'],
 ready:['Расширение подключено','Открой FACEIT для синхронизации','ok','Открыть FACEIT'],
 accepted:['Загружаем демо','Получаем запись с FACEIT','clock'],
 resume:['Открой FACEIT','Есть матчи для загрузки','info','Открыть FACEIT'],
 downloading:['Загружаем демо','Получаем запись с FACEIT','busy'],
 preparing:['Проверяем демо','Готовим запись к анализу','busy'],
 roster:['Определяем игроков','Ищем тебя в записи матча','busy'],
 analyzing:['Анализируем матч','Результат появится в Firstpeek','busy'],
 queued:['Матч в очереди','Ждём начала анализа','clock']
}
export function resolveState(key){
 const id=({issue:'loading',busy:'checking',denied:'challenge'})[key]||key
 return Object.hasOwn(states,id)?id:'error'
}
