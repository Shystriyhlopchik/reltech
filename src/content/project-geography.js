// Regional markers represent cities/areas from the portfolio, not facility coordinates.
// Add project IDs only after the object's description has been supplied.
export const geographyRegions = [
  {id: 'kaliningrad', name: 'Калининград', coordinates: [20.51, 54.71], label: [-6, 30], projects: [], pending: true},
  {id: 'petersburg', name: 'Санкт-Петербург', coordinates: [30.32, 59.94], label: [-12, -24], projects: [19]},
  {id: 'moscow', name: 'Москва и область', coordinates: [37.85, 55.97], label: [-22, 38], projects: [20, 21, 42]},
  {id: 'cheboksary', name: 'Чебоксары', coordinates: [47.25, 56.14], label: [8, -26], projects: [23, 25], hub: true},
  {id: 'udmurtia', name: 'Удмуртия', coordinates: [53.20, 56.85], label: [8, 10], projects: [41]},
  {id: 'volgograd', name: 'Волгоградская область', coordinates: [44.51, 48.71], label: [-70, 32], projects: [40]},
  {id: 'krasnodar', name: 'Краснодар', coordinates: [38.98, 45.04], label: [-95, 10], projects: [34]},
  {id: 'tyumen', name: 'Тюменская область', coordinates: [65.53, 57.15], label: [-70, 28], projects: [24, 28, 37]},
  {id: 'yugra', name: 'Ханты-Мансийский АО', coordinates: [72.84, 60.75], label: [-45, -35], projects: [16, 29, 30, 33, 35]},
  {id: 'norilsk', name: 'Норильск', coordinates: [88.20, 69.35], label: [15, -22], projects: [22, 26, 27, 43, 45, 46]},
  {id: 'krasnoyarsk', name: 'Красноярский край', coordinates: [92.87, 56.01], label: [-75, -24], projects: [14, 15]},
  {id: 'buryatia', name: 'Бурятия', coordinates: [106.51, 51.29], label: [-22, 30], projects: [44]},
  {id: 'amur', name: 'Амурская область', coordinates: [129.78, 51.25], label: [-95, -28], projects: [38, 39]},
  {id: 'khabarovsk', name: 'Хабаровск', coordinates: [135.07, 48.48], label: [-26, -27], projects: [4, 9]},
  {id: 'primorye', name: 'Приморье', coordinates: [132.89, 44.60], label: [-28, 38], projects: [1, 2, 3, 5, 6, 8, 10, 11, 13]},
  {id: 'sakhalin', name: 'Сахалин', coordinates: [142.74, 50.70], label: [18, 10], projects: [], pending: true}
];

export const unlocatedProjects = [7, 12, 17, 18, 31, 32, 36];

export function projectCountLabel(count) {
  const last = count % 10, lastTwo = count % 100;
  const noun = lastTwo >= 11 && lastTwo <= 14 ? 'объектов' : last === 1 ? 'объект' : last >= 2 && last <= 4 ? 'объекта' : 'объектов';
  return `${count} ${noun}`;
}
