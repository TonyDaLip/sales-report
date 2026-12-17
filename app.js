const formatNumber = (value, digits = 0) => new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: digits,
}).format(value);

const metrics = {
  warm: { name: 'Тёплые контакты', values: [92, 127, 176], max: 200, unit: 'контакта' },
  hot: { name: 'Горячие заявки', values: [9, 14, 18], max: 20, unit: 'заявок' },
};

const chart = document.querySelector('#traffic-chart');
const metricButtons = document.querySelectorAll('[data-metric]');
const monthButtons = document.querySelectorAll('[data-month]');

function displayMonth(index) {
  const warm = metrics.warm.values[index];
  const hot = metrics.hot.values[index];

  monthButtons.forEach((button) => {
    const active = Number(button.dataset.month) === index;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  chart.querySelectorAll('.bar-group').forEach((group, groupIndex) => {
    group.classList.toggle('selected-month', groupIndex === index);
  });

  document.querySelector('#warm-kpi').textContent = warm;
  document.querySelector('#hot-kpi').textContent = hot;
  document.querySelector('#ratio-kpi').textContent = formatNumber(hot / warm * 100, 1);
  document.querySelector('#ratio-count').textContent = `1 : ${formatNumber(warm / hot, 1)}`;
  document.querySelector('#warm-delta').textContent = index === 0 ? 'Начало периода' : `+${formatNumber((warm / metrics.warm.values[0] - 1) * 100)}% к июню`;
  document.querySelector('#hot-delta').textContent = index === 0 ? 'Начало периода' : `+${formatNumber((hot / metrics.hot.values[0] - 1) * 100)}% к июню`;
}

monthButtons.forEach((button) => button.addEventListener('click', () => displayMonth(Number(button.dataset.month))));

function displayMetric(key) {
  const metric = metrics[key];
  const [june, july, august] = metric.values;
  const growth = (from, to) => formatNumber((to / from - 1) * 100, 1);

  metricButtons.forEach((button) => {
    const active = button.dataset.metric === key;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  chart.classList.toggle('hot', key === 'hot');
  document.querySelector('.chart-insight').classList.toggle('hot-insight', key === 'hot');
  chart.setAttribute('aria-label', `${metric.name} в день: июнь — ${june}, июль — ${july}, август — ${august}`);
  chart.querySelectorAll('[data-axis]').forEach((label) => {
    label.textContent = metric.max * Number(label.dataset.axis) / 4;
  });
  chart.querySelectorAll('.bar').forEach((bar, index) => {
    bar.style.setProperty('--height', `${metric.values[index] / metric.max * 100}%`);
    bar.querySelector('.bar-value').textContent = metric.values[index];
  });

  document.querySelector('#chart-caption').textContent = metric.name;
  document.querySelector('#metric-growth').textContent = `+${growth(june, august)}%`;
  document.querySelector('#metric-detail').textContent = `В августе ежедневно поступало на ${august - june} ${metric.unit} больше, чем в июне.`;
  document.querySelector('#metric-change').textContent = `+${growth(june, july)}% в июле · +${growth(july, august)}% в августе`;
}

metricButtons.forEach((button) => button.addEventListener('click', () => displayMetric(button.dataset.metric)));

const funnelCard = document.querySelector('.funnel-card');
const funnelButtons = document.querySelectorAll('[data-funnel-mode]');
const funnelNotes = {
  compare: 'Сравните результаты двух групп',
  warm: 'Конверсия из 100 тёплых контактов',
  hot: 'Конверсия из 100 горячих заявок',
};

funnelButtons.forEach((button) => button.addEventListener('click', () => {
  const mode = button.dataset.funnelMode;
  funnelCard.dataset.mode = mode;
  document.querySelector('#funnel-mode-note').textContent = funnelNotes[mode];
  funnelButtons.forEach((option) => {
    const active = option.dataset.funnelMode === mode;
    option.classList.toggle('active', active);
    option.setAttribute('aria-pressed', String(active));
  });
}));

const scenarios = {
  normal: { name: 'Обычный режим', contacts: 176, days: 7 },
  launch: { name: 'Средний запуск', contacts: 420, days: 2 },
  peak: { name: 'Максимальный пик', contacts: 690, days: 2 },
};

const initialSettings = { dailyHours: 48, shiftHours: 7, reserve: 20, shifts: 5, scenario: 'normal' };
const settings = { ...initialSettings };
const dailyInput = document.querySelector('#daily-hours');
const shiftInput = document.querySelector('#shift-hours');
const reserveInput = document.querySelector('#reserve');
const scenarioButtons = document.querySelectorAll('[data-scenario]');
const shiftsButtons = document.querySelectorAll('[data-shifts]');
const recommendationToggle = document.querySelector('#recommendation-toggle');
const recommendationContent = document.querySelector('#recommendation-content');

recommendationToggle.addEventListener('click', () => {
  const expanded = recommendationToggle.getAttribute('aria-expanded') === 'true';
  recommendationToggle.setAttribute('aria-expanded', String(!expanded));
  recommendationToggle.innerHTML = expanded
    ? 'Показать рекомендацию <span aria-hidden="true">↓</span>'
    : 'Скрыть рекомендацию <span aria-hidden="true">↑</span>';
  recommendationContent.hidden = expanded;
});

function calculateStaff({ dailyHours, shiftHours, reserve, shifts, scenario }) {
  const selected = scenarios[scenario];
  const ordinaryDays = 7 - selected.days;
  const requiredHours = dailyHours * selected.contacts / scenarios.normal.contacts;
  const ordinaryManagers = Math.ceil(dailyHours / shiftHours);
  const dailyManagers = Math.ceil(requiredHours / shiftHours);
  const weeklyHours = ordinaryDays * dailyHours + selected.days * requiredHours;
  const weeklyShifts = ordinaryDays * ordinaryManagers + selected.days * dailyManagers;
  const hoursStaff = Math.ceil(weeklyHours / (shiftHours * shifts));
  const baseStaff = Math.max(dailyManagers, Math.ceil(weeklyShifts / shifts));
  const recommended = Math.ceil(baseStaff * (100 + reserve) / 100);

  return { selected, ordinaryDays, requiredHours, ordinaryManagers, dailyManagers,
    weeklyShifts, hoursStaff, baseStaff, recommended };
}

function displayCalculator() {
  const result = calculateStaff(settings);
  const { dailyHours, shiftHours, reserve, shifts, scenario } = settings;
  const { selected, ordinaryDays, requiredHours, ordinaryManagers, dailyManagers,
    weeklyShifts, hoursStaff, baseStaff, recommended } = result;

  dailyInput.value = dailyHours;
  shiftInput.value = shiftHours;
  reserveInput.value = reserve;
  document.querySelector('#daily-value').textContent = `${formatNumber(dailyHours, 1)} ч`;
  document.querySelector('#shift-value').textContent = `${formatNumber(shiftHours, 1)} ч`;
  document.querySelector('#reserve-value').textContent = `${reserve}%`;

  scenarioButtons.forEach((button) => {
    const active = button.dataset.scenario === scenario;
    button.classList.toggle('selected', active);
    button.setAttribute('aria-pressed', String(active));
  });
  shiftsButtons.forEach((button) => {
    const active = Number(button.dataset.shifts) === shifts;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  document.querySelector('#result-scenario').textContent = `${selected.name} · ${scenario === 'normal' ? '7 дней' : '2 дня + 5 обычных'}`;
  document.querySelector('#recommended').textContent = recommended;
  document.querySelector('#result-summary').textContent = `${baseStaff} в базовом штате + ${recommended - baseStaff} в резерве.`;
  document.querySelector('#required-hours').textContent = `${formatNumber(requiredHours, 1)} ч`;
  document.querySelector('#daily-managers').textContent = dailyManagers;
  document.querySelector('#base-staff').textContent = baseStaff;
  document.querySelector('#hours-staff').textContent = hoursStaff;

  const selectedDay = `${formatNumber(requiredHours, 1)} ÷ ${formatNumber(shiftHours, 1)} ≈ ${formatNumber(requiredHours / shiftHours, 2)} → ${dailyManagers} в смене.`;
  const weeklyCalculation = scenario === 'normal'
    ? `${dailyManagers} × 7 ÷ ${shifts}`
    : `(${ordinaryManagers} × ${ordinaryDays} + ${dailyManagers} × ${selected.days}) ÷ ${shifts}`;
  const weeklyMinimum = Math.ceil(weeklyShifts / shifts);
  const fullCoverage = `${weeklyCalculation} ≈ ${formatNumber(weeklyShifts / shifts, 2)} → ${weeklyMinimum} по недельным сменам.`;
  const peakCoverage = dailyManagers > weeklyMinimum ? ` Для одновременного покрытия нужно ${baseStaff}.` : '';
  document.querySelector('#formula-text').textContent = `${selectedDay} ${fullCoverage}${peakCoverage} С резервом ${reserve}%: ${recommended}.`;
  document.querySelector('#scenario-note').textContent = scenario === 'normal'
    ? 'Отдел работает ежедневно. Численность округляется вверх для покрытия полных смен; отдельно показан минимум по полезным часам.'
    : `Условная оценка: ${formatNumber(selected.contacts / scenarios.normal.contacts, 1)}× обычной нагрузки, 2 дня запуска и 5 обычных дней. В дни запуска нужен одновременный выход ${dailyManagers} менеджеров; можно рассмотреть временное усиление.`;

  const normal = calculateStaff({ ...settings, scenario: 'normal' });
  document.querySelector('#decision-summary').textContent = `При графике ${shifts}/${7 - shifts} и резерве ${reserve}% базовый штат составляет ${normal.baseStaff} чел., дополнительный резерв — ${normal.recommended - normal.baseStaff} чел. Для обычного дня требуется ${normal.dailyManagers} чел. в смене.`;
  document.querySelector('#decision-headcount').textContent = normal.recommended;
  document.querySelector('#decision-reserve').textContent = `${normal.baseStaff} + ${normal.recommended - normal.baseStaff} в резерве`;
  document.querySelector('#decision-scenario').hidden = scenario === 'normal';
  document.querySelector('#decision-scenario-text').textContent = `Выбранный сценарий: ${selected.name.toLowerCase()}. Потребность — ${dailyManagers} в смене и ${recommended} чел. в расчётном штате с резервом при заданных допущениях. Для двух дней запуска стоит рассмотреть временное усиление.`;
}

dailyInput.addEventListener('input', () => {
  settings.dailyHours = Number(dailyInput.value);
  displayCalculator();
});
shiftInput.addEventListener('input', () => {
  settings.shiftHours = Number(shiftInput.value);
  displayCalculator();
});
reserveInput.addEventListener('input', () => {
  settings.reserve = Number(reserveInput.value);
  displayCalculator();
});
scenarioButtons.forEach((button) => button.addEventListener('click', () => {
  settings.scenario = button.dataset.scenario;
  displayCalculator();
}));
shiftsButtons.forEach((button) => button.addEventListener('click', () => {
  settings.shifts = Number(button.dataset.shifts);
  displayCalculator();
}));
document.querySelector('#reset-calculator').addEventListener('click', () => {
  Object.assign(settings, initialSettings);
  displayCalculator();
});
displayMetric('warm');
displayMonth(2);
displayCalculator();
