// Regional markers represent cities/areas from the portfolio, not facility coordinates.
// Add project IDs only after the object's description has been supplied.
export const geographyRegions = [
  {id: 'kaliningrad', name: 'Калининград', coordinates: [20.51, 54.71], label: [-6, 30], projects: [], pending: true},
  {id: 'petersburg', name: 'Санкт-Петербург', coordinates: [30.32, 59.94], label: [-12, -24], projects: [19]},
  {id: 'moscow', name: 'Московская область', coordinates: [37.85, 55.97], label: [-22, 38], projects: [20, 21]},
  {id: 'cheboksary', name: 'Чебоксары', coordinates: [47.25, 56.14], label: [-58, 20], projects: [23, 25], hub: true},
  {id: 'tyumen', name: 'Тюмень', coordinates: [65.53, 57.15], label: [-16, 36], projects: [24]},
  {id: 'yugra', name: 'Пыть-Ях', coordinates: [72.84, 60.75], label: [-28, -24], projects: [16]},
  {id: 'norilsk', name: 'Норильск', coordinates: [88.20, 69.35], label: [15, -22], projects: [22, 26]},
  {id: 'krasnoyarsk', name: 'Красноярский край', coordinates: [92.87, 56.01], label: [-20, 35], projects: [14, 15]},
  {id: 'khabarovsk', name: 'Хабаровск', coordinates: [135.07, 48.48], label: [-26, -27], projects: [4, 9]},
  {id: 'primorye', name: 'Приморье', coordinates: [132.89, 44.60], label: [-28, 38], projects: [1, 2, 3, 5, 6, 8, 10, 11, 13]},
  {id: 'sakhalin', name: 'Сахалин', coordinates: [142.74, 50.70], label: [18, 10], projects: [], pending: true}
];

export const unlocatedProjects = [7, 12, 17, 18];

export function projectCountLabel(count) {
  const last = count % 10, lastTwo = count % 100;
  const noun = lastTwo >= 11 && lastTwo <= 14 ? 'объектов' : last === 1 ? 'объект' : last >= 2 && last <= 4 ? 'объекта' : 'объектов';
  return `${count} ${noun}`;
}
