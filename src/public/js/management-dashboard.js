document.addEventListener('DOMContentLoaded', () => {
  const configNode = document.querySelector('[data-management-radar-config]');
  const canvas = document.getElementById('managementRadarChart');

  if (!configNode || !canvas || typeof window.Chart !== 'function') {
    return;
  }

  let labels = [];
  let values = [];

  try {
    labels = JSON.parse(configNode.getAttribute('data-radar-labels') || '[]');
    values = JSON.parse(configNode.getAttribute('data-radar-values') || '[]');
  } catch (error) {
    return;
  }

  const context = canvas.getContext('2d');

  if (!context || !labels.length || labels.length !== values.length) {
    return;
  }

  new window.Chart(context, {
    type: 'radar',
    data: {
      labels,
      datasets: [
        {
          label: 'Salud del ámbito',
          data: values,
          fill: true,
          backgroundColor: 'rgba(35, 86, 216, 0.16)',
          borderColor: 'rgba(35, 86, 216, 1)',
          borderWidth: 2,
          pointBackgroundColor: 'rgba(35, 86, 216, 1)',
          pointBorderColor: '#ffffff',
          pointHoverBackgroundColor: '#ffffff',
          pointHoverBorderColor: 'rgba(35, 86, 216, 1)',
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      scales: {
        r: {
          min: 0,
          max: 100,
          ticks: {
            stepSize: 20,
            backdropColor: 'transparent',
          },
          pointLabels: {
            font: {
              size: 12,
            },
          },
        },
      },
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          callbacks: {
            label(context) {
              const value = Number(context.raw);
              return `${context.label}: ${Number.isFinite(value) ? value.toFixed(2) : '-'} / 100`;
            },
          },
        },
      },
    },
  });
});
