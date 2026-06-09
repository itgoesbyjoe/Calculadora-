import React, { useState } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import './App.css';

// Registro básico de Chart.js.
// Sin esto, los gráficos no se pueden dibujar en React.
ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
);

const MONTHS_IN_YEAR = 12;

// Formateador reutilizado por las tres calculadoras.
const moneyFormatter = new Intl.NumberFormat('es-DO', {
  style: 'currency',
  currency: 'DOP',
  maximumFractionDigits: 2,
});

// Opciones sencillas para que todos los gráficos tengan el mismo estilo.
const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom',
    },
  },
};

const lineOptions = {
  ...chartOptions,
  scales: {
    x: {
      grid: { display: false },
    },
    y: {
      beginAtZero: true,
    },
  },
};

function formatMoney(value) {
  return moneyFormatter.format(Number.isFinite(value) ? value : 0);
}

function toNumber(value) {
  return Number(value) || 0;
}

// Calcula la cuota fija mensual usando la fórmula financiera tradicional.
function calculateMonthlyPayment(principal, annualRate, months) {
  const monthlyRate = annualRate / 100 / MONTHS_IN_YEAR;

  if (principal <= 0 || months <= 0) return 0;
  if (monthlyRate === 0) return principal / months;

  const factor = (1 + monthlyRate) ** months;
  return (principal * monthlyRate * factor) / (factor - 1);
}

// Genera una tabla mes a mes con pago, interés, capital y balance restante.
function buildAmortization(principal, annualRate, months, monthlyExtra = 0) {
  const monthlyRate = annualRate / 100 / MONTHS_IN_YEAR;
  const basePayment = calculateMonthlyPayment(principal, annualRate, months);
  const rows = [];
  let balance = principal;
  let totalInterest = 0;

  for (let month = 1; month <= months && balance > 0.01; month += 1) {
    const interest = balance * monthlyRate;
    const principalPayment = Math.min(basePayment - interest, balance);
    const payment = principalPayment + interest + monthlyExtra;

    balance = Math.max(balance - principalPayment, 0);
    totalInterest += interest;

    rows.push({
      month,
      payment,
      interest,
      principal: principalPayment,
      balance,
    });
  }

  return {
    rows,
    monthlyPayment: basePayment + monthlyExtra,
    totalInterest,
    totalPaid: principal + totalInterest + monthlyExtra * rows.length,
  };
}

// Componente principal de la aplicación.
// Para fines académicos, todo el estado se maneja con useState en este archivo.
function App() {
  const [activeCalculator, setActiveCalculator] = useState('consumo');

  // Estados de cada formulario.
  const [consumerLoan, setConsumerLoan] = useState({
    amount: 250000,
    annualRate: 18,
    months: 48,
    insurance: 450,
  });

  const [mortgage, setMortgage] = useState({
    homePrice: 6500000,
    downPayment: 1300000,
    annualRate: 10.5,
    years: 25,
    propertyTaxRate: 1,
    insurance: 4800,
  });

  const [investment, setInvestment] = useState({
    initialAmount: 100000,
    monthlyContribution: 15000,
    annualReturn: 8.5,
    years: 15,
  });

  // Actualiza cualquier formulario sin crear hooks personalizados.
  function updateForm(setForm, field, value) {
    setForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));
  }

  // Validaciones simples para mantener el ejemplo fácil de leer.
  const consumerValid =
    toNumber(consumerLoan.amount) > 0 &&
    toNumber(consumerLoan.annualRate) >= 0 &&
    toNumber(consumerLoan.months) > 0 &&
    toNumber(consumerLoan.insurance) >= 0;

  const mortgageValid =
    toNumber(mortgage.homePrice) > 0 &&
    toNumber(mortgage.downPayment) >= 0 &&
    toNumber(mortgage.downPayment) <= toNumber(mortgage.homePrice) &&
    toNumber(mortgage.annualRate) >= 0 &&
    toNumber(mortgage.years) > 0 &&
    toNumber(mortgage.propertyTaxRate) >= 0 &&
    toNumber(mortgage.insurance) >= 0;

  const investmentValid =
    toNumber(investment.initialAmount) >= 0 &&
    toNumber(investment.monthlyContribution) >= 0 &&
    toNumber(investment.years) > 0;

  // Resultados calculados en cada render.
  // Esto es suficiente para un proyecto académico pequeño.
  const consumerResult = consumerValid
    ? buildAmortization(
        toNumber(consumerLoan.amount),
        toNumber(consumerLoan.annualRate),
        toNumber(consumerLoan.months),
        toNumber(consumerLoan.insurance),
      )
    : null;

  const mortgagePrincipal = Math.max(
    toNumber(mortgage.homePrice) - toNumber(mortgage.downPayment),
    0,
  );
  const mortgageMonths = toNumber(mortgage.years) * MONTHS_IN_YEAR;
  const mortgageLoan = mortgageValid
    ? buildAmortization(
        mortgagePrincipal,
        toNumber(mortgage.annualRate),
        mortgageMonths,
      )
    : null;
  const mortgageTaxes =
    (toNumber(mortgage.homePrice) * (toNumber(mortgage.propertyTaxRate) / 100)) /
    MONTHS_IN_YEAR;
  const mortgageMonthlyPayment = mortgageLoan
    ? mortgageLoan.monthlyPayment + mortgageTaxes + toNumber(mortgage.insurance)
    : 0;

  const investmentResult = investmentValid
    ? calculateInvestment(investment)
    : null;

  return (
    <main className="app-page">
      <section className="container py-4 py-lg-5">
        {/* Encabezado principal de la plataforma */}
        <header className="app-header mb-4">
          <h1 className="fw-bold mb-2">Calculadora Financiera</h1>
        </header>

        {/* Botones para cambiar entre las tres calculadoras */}
        <div className="row g-2 mb-4">
          <TabButton
            active={activeCalculator === 'consumo'}
            label="Préstamo de Consumo"
            onClick={() => setActiveCalculator('consumo')}
          />
          <TabButton
            active={activeCalculator === 'hipotecario'}
            label="Préstamo Hipotecario"
            onClick={() => setActiveCalculator('hipotecario')}
          />
          <TabButton
            active={activeCalculator === 'inversion'}
            label="Cálculo de Inversiones"
            onClick={() => setActiveCalculator('inversion')}
          />
        </div>

        {activeCalculator === 'consumo' && (
          <ConsumerLoanSection
            form={consumerLoan}
            result={consumerResult}
            isValid={consumerValid}
            onChange={(field, value) =>
              updateForm(setConsumerLoan, field, value)
            }
          />
        )}

        {activeCalculator === 'hipotecario' && (
          <MortgageSection
            form={mortgage}
            result={mortgageLoan}
            principal={mortgagePrincipal}
            monthlyTaxes={mortgageTaxes}
            monthlyPayment={mortgageMonthlyPayment}
            isValid={mortgageValid}
            onChange={(field, value) => updateForm(setMortgage, field, value)}
          />
        )}

        {activeCalculator === 'inversion' && (
          <InvestmentSection
            form={investment}
            result={investmentResult}
            isValid={investmentValid}
            onChange={(field, value) => updateForm(setInvestment, field, value)}
          />
        )}
      </section>
    </main>
  );
}

// Sección 1: calculadora de préstamo de consumo.
function ConsumerLoanSection({ form, result, isValid, onChange }) {
  const chartData = {
    labels: ['Capital', 'Interés', 'Seguro'],
    datasets: [
      {
        data: [
          toNumber(form.amount),
          result?.totalInterest || 0,
          toNumber(form.insurance) * (result?.rows.length || 0),
        ],
        backgroundColor: ['#0f766e', '#ca8a04', '#2563eb'],
      },
    ],
  };

  const balanceData = {
    labels: result?.rows.map((row) => `Mes ${row.month}`) || [],
    datasets: [
      {
        label: 'Balance pendiente',
        data: result?.rows.map((row) => row.balance) || [],
        borderColor: '#0f766e',
        backgroundColor: 'rgba(15, 118, 110, 0.12)',
        fill: true,
        pointRadius: 0,
      },
    ],
  };

  return (
    <CalculatorLayout
      title="Préstamo de Consumo"
      form={
        <>
          <NumberInput
            label="Monto solicitado"
            value={form.amount}
            prefix="RD$"
            onChange={(value) => onChange('amount', value)}
          />
          <NumberInput
            label="Tasa anual"
            value={form.annualRate}
            suffix="%"
            onChange={(value) => onChange('annualRate', value)}
          />
          <NumberInput
            label="Plazo"
            value={form.months}
            suffix="meses"
            onChange={(value) => onChange('months', value)}
          />
          <NumberInput
            label="Seguro mensual"
            value={form.insurance}
            prefix="RD$"
            onChange={(value) => onChange('insurance', value)}
          />
        </>
      }
    >
      {!isValid && <ValidationMessage />}

      {result && (
        <>
          <ResultGrid
            items={[
              ['Cuota mensual', formatMoney(result.monthlyPayment)],
              ['Total a pagar', formatMoney(result.totalPaid)],
              ['Interés total', formatMoney(result.totalInterest)],
              ['Capital financiado', formatMoney(toNumber(form.amount))],
            ]}
          />

          <div className="row g-3">
            <ChartCard title="Distribución del pago total">
              <Doughnut data={chartData} options={chartOptions} />
            </ChartCard>
            <ChartCard title="Balance pendiente">
              <Line data={balanceData} options={lineOptions} />
            </ChartCard>
          </div>

        </>
      )}
    </CalculatorLayout>
  );
}

// Sección 2: calculadora de préstamo hipotecario.
function MortgageSection({
  form,
  result,
  principal,
  monthlyTaxes,
  monthlyPayment,
  isValid,
  onChange,
}) {
  const paymentData = {
    labels: ['Capital e interés', 'Impuestos', 'Seguro'],
    datasets: [
      {
        data: [
          result?.monthlyPayment || 0,
          monthlyTaxes,
          toNumber(form.insurance),
        ],
        backgroundColor: ['#0f766e', '#ca8a04', '#e11d48'],
      },
    ],
  };

  const balanceData = {
    labels: result?.rows.map((row) => `Mes ${row.month}`) || [],
    datasets: [
      {
        label: 'Balance hipotecario',
        data: result?.rows.map((row) => row.balance) || [],
        borderColor: '#2563eb',
        backgroundColor: 'rgba(37, 99, 235, 0.12)',
        fill: true,
        pointRadius: 0,
      },
    ],
  };

  return (
    <CalculatorLayout
      title="Préstamo Hipotecario"
      form={
        <>
          <NumberInput
            label="Precio de la vivienda"
            value={form.homePrice}
            prefix="RD$"
            onChange={(value) => onChange('homePrice', value)}
          />
          <NumberInput
            label="Inicial"
            value={form.downPayment}
            prefix="RD$"
            onChange={(value) => onChange('downPayment', value)}
          />
          <NumberInput
            label="Tasa anual"
            value={form.annualRate}
            suffix="%"
            onChange={(value) => onChange('annualRate', value)}
          />
          <NumberInput
            label="Plazo"
            value={form.years}
            suffix="años"
            onChange={(value) => onChange('years', value)}
          />
          <NumberInput
            label="Impuesto anual"
            value={form.propertyTaxRate}
            suffix="%"
            onChange={(value) => onChange('propertyTaxRate', value)}
          />
          <NumberInput
            label="Seguro mensual"
            value={form.insurance}
            prefix="RD$"
            onChange={(value) => onChange('insurance', value)}
          />
        </>
      }
    >
      {!isValid && <ValidationMessage />}

      {result && (
        <>
          <ResultGrid
            items={[
              ['Cuota estimada', formatMoney(monthlyPayment)],
              ['Financiamiento', formatMoney(principal)],
              [
                'Inicial',
                `${((toNumber(form.downPayment) / toNumber(form.homePrice)) * 100).toFixed(2)}%`,
              ],
              ['Interés total', formatMoney(result.totalInterest)],
            ]}
          />

          <div className="row g-3">
            <ChartCard title="Componentes de la cuota">
              <Doughnut data={paymentData} options={chartOptions} />
            </ChartCard>
            <ChartCard title="Balance del préstamo">
              <Line data={balanceData} options={lineOptions} />
            </ChartCard>
          </div>
        </>
      )}
    </CalculatorLayout>
  );
}

// Sección 3: calculadora de inversiones con aportes mensuales.
function InvestmentSection({ form, result, isValid, onChange }) {
  const growthData = {
    labels: result?.series.map((row) => `Año ${row.year}`) || [],
    datasets: [
      {
        label: 'Valor acumulado',
        data: result?.series.map((row) => row.balance) || [],
        borderColor: '#0f766e',
        backgroundColor: 'rgba(15, 118, 110, 0.12)',
        fill: true,
      },
    ],
  };

  const compositionData = {
    labels: result?.series.map((row) => `Año ${row.year}`) || [],
    datasets: [
      {
        label: 'Aportes',
        data: result?.series.map((row) => row.contributions) || [],
        backgroundColor: '#2563eb',
      },
      {
        label: 'Ganancias',
        data: result?.series.map((row) => row.earnings) || [],
        backgroundColor: '#ca8a04',
      },
    ],
  };

  return (
    <CalculatorLayout
      title="Cálculo de Inversiones"
      form={
        <>
          <NumberInput
            label="Capital inicial"
            value={form.initialAmount}
            prefix="RD$"
            onChange={(value) => onChange('initialAmount', value)}
          />
          <NumberInput
            label="Aporte mensual"
            value={form.monthlyContribution}
            prefix="RD$"
            onChange={(value) => onChange('monthlyContribution', value)}
          />
          <NumberInput
            label="Rendimiento anual"
            value={form.annualReturn}
            suffix="%"
            onChange={(value) => onChange('annualReturn', value)}
          />
          <NumberInput
            label="Horizonte"
            value={form.years}
            suffix="años"
            onChange={(value) => onChange('years', value)}
          />
        </>
      }
    >
      {!isValid && <ValidationMessage />}

      {result && (
        <>
          <ResultGrid
            items={[
              ['Valor futuro', formatMoney(result.futureValue)],
              ['Aportes totales', formatMoney(result.totalContributions)],
              ['Ganancia estimada', formatMoney(result.totalEarnings)],
              ['Horizonte', `${form.years} años`],
            ]}
          />

          <div className="row g-3">
            <ChartCard title="Crecimiento proyectado">
              <Line data={growthData} options={lineOptions} />
            </ChartCard>
            <ChartCard title="Aportes vs. ganancias">
              <Bar
                data={compositionData}
                options={{
                  ...chartOptions,
                  scales: {
                    x: { stacked: true },
                    y: { stacked: true, beginAtZero: true },
                  },
                }}
              />
            </ChartCard>
          </div>
        </>
      )}
    </CalculatorLayout>
  );
}

// Cálculo de inversiones: capital inicial + aportes mensuales + rendimiento.
function calculateInvestment(form) {
  const monthlyRate = toNumber(form.annualReturn) / 100 / MONTHS_IN_YEAR;
  const totalMonths = toNumber(form.years) * MONTHS_IN_YEAR;
  let balance = toNumber(form.initialAmount);
  let contributions = toNumber(form.initialAmount);
  const series = [{ year: 0, balance, contributions, earnings: 0 }];

  for (let month = 1; month <= totalMonths; month += 1) {
    balance *= 1 + monthlyRate;
    balance += toNumber(form.monthlyContribution);
    contributions += toNumber(form.monthlyContribution);

    if (month % MONTHS_IN_YEAR === 0) {
      series.push({
        year: month / MONTHS_IN_YEAR,
        balance,
        contributions,
        earnings: balance - contributions,
      });
    }
  }

  return {
    futureValue: balance,
    totalContributions: contributions,
    totalEarnings: balance - contributions,
    series,
  };
}

// Componentes pequeños colocados en el mismo archivo para reducir la estructura.
function TabButton({ label, active, onClick }) {
  return (
    <div className="col-12 col-md-4">
      <button
        type="button"
        className={`btn w-100 py-3 fw-semibold ${
          active ? 'btn-success' : 'btn-outline-success'
        }`}
        onClick={onClick}
      >
        {label}
      </button>
    </div>
  );
}

function CalculatorLayout({ title, form, children }) {
  return (
    <div className="row g-4">
      <section className="col-12 col-lg-4">
        <div className="card shadow-sm calculator-card">
          <div className="card-body">
            <h2 className="h4 fw-bold mb-4">{title}</h2>
            {form}
          </div>
        </div>
      </section>

      <section className="col-12 col-lg-8">
        <div className="d-grid gap-3">{children}</div>
      </section>
    </div>
  );
}

function NumberInput({ label, value, prefix, suffix, onChange }) {
  return (
    <div className="mb-3">
      <label className="form-label fw-semibold">{label}</label>
      <div className="input-group">
        {prefix && <span className="input-group-text">{prefix}</span>}
        <input
          className="form-control"
          type="number"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        {suffix && <span className="input-group-text">{suffix}</span>}
      </div>
    </div>
  );
}

function ResultGrid({ items }) {
  return (
    <div className="row g-3">
      {items.map(([label, value], index) => (
        <div className="col-12 col-md-6" key={label}>
          <article
            className={`card h-100 shadow-sm result-card ${
              index === 0 ? 'main-result' : ''
            }`}
          >
            <div className="card-body">
              <p className="text-secondary text-uppercase small fw-bold mb-2">
                {label}
              </p>
              <h3 className="h4 fw-bold mb-0">{value}</h3>
            </div>
          </article>
        </div>
      ))}
    </div>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className="col-12 col-xl-6">
      <article className="card shadow-sm chart-card">
        <div className="card-body">
          <h3 className="h6 fw-bold mb-3">{title}</h3>
          <div className="chart-box">{children}</div>
        </div>
      </article>
    </div>
  );
}

function ValidationMessage() {
  return (
    <div className="alert alert-warning mb-0">
      Revisa los valores ingresados. Los montos y plazos deben ser válidos.
    </div>
  );
}

function AmortizationTable({ rows }) {
  return (
    <div className="card shadow-sm">
      <div className="card-body">
        <h3 className="h6 fw-bold mb-3">Tabla de amortización</h3>
        <div className="table-responsive table-wrapper">
          <table className="table table-sm table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Mes</th>
                <th>Pago</th>
                <th>Interés</th>
                <th>Capital</th>
                <th>Balance</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 120).map((row) => (
                <tr key={row.month}>
                  <td>{row.month}</td>
                  <td>{formatMoney(row.payment)}</td>
                  <td>{formatMoney(row.interest)}</td>
                  <td>{formatMoney(row.principal)}</td>
                  <td>{formatMoney(row.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default App;
