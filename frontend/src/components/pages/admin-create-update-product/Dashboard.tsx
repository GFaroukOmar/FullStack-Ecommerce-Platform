import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from "recharts";

type Order = {
  id: string;
  customer: string;
  total: number;
  status: "Paid" | "Pending" | "Refunded";
  date: string;
};

type Product = {
  id: string;
  name: string;
  price: number;
  stock: number;
  sold: number;
};

const kpiData = {
  revenue: 12458.75,
  orders: 342,
  customers: 281,
  conversion: 3.8,
};

const salesData = [
  { date: "Mon", sales: 1200 },
  { date: "Tue", sales: 2100 },
  { date: "Wed", sales: 800 },
  { date: "Thu", sales: 1600 },
  { date: "Fri", sales: 2400 },
  { date: "Sat", sales: 2000 },
  { date: "Sun", sales: 2780 },
];

const orders: Order[] = [
  { id: "#3251", customer: "Amine B.", total: 129.99, status: "Paid", date: "2025-08-07" },
  { id: "#3250", customer: "Lina T.", total: 49.5, status: "Pending", date: "2025-08-06" },
  { id: "#3249", customer: "Rachid K.", total: 299.0, status: "Refunded", date: "2025-08-05" },
  { id: "#3248", customer: "Sofia M.", total: 19.99, status: "Paid", date: "2025-08-05" },
];

const products: Product[] = [
  { id: "p1", name: "Sneaker Classic", price: 79.99, stock: 24, sold: 129 },
  { id: "p2", name: "Vintage Jacket", price: 119.0, stock: 12, sold: 87 },
  { id: "p3", name: "Leather Wallet", price: 49.5, stock: 60, sold: 44 },
  { id: "p4", name: "Smart Watch", price: 199.99, stock: 8, sold: 55 },
];

const activities = [
  { id: 1, text: "New review on 'Sneaker Classic' — 5★", time: "2h" },
  { id: 2, text: "Stock low for 'Smart Watch' (8 left)", time: "4h" },
  { id: 3, text: "New order #3251 by Amine B.", time: "6h" },
  { id: 4, text: "Promo 'Back to school' started", time: "1d" },
];

export default function EcommerceDashboard() {
  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="brand">
          <div className="logo">EC</div>
          <div>
            <h3>EcomPro</h3>
            <p>Admin Dashboard</p>
          </div>
        </div>
        <nav>
          {[
            "Overview",
            "Orders",
            "Products",
            "Customers",
            "Marketing",
            "Analytics",
            "Settings",
          ].map((item) => (
            <a key={item} href="#" onClick={(e) => e.preventDefault()}>{item}</a>
          ))}
        </nav>
        <div className="quick-actions">
          <button>New product</button>
          <button>Create discount</button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h1>Dashboard</h1>
            <p>Overview of store performance — everything you need at a glance</p>
          </div>
          <div className="actions">
            <span>Aug 1 - Aug 8</span>
            <button>Export</button>
            <div className="avatar">F</div>
          </div>
        </header>

        <section className="kpi-grid">
          <div className="kpi-card">
            <p>Revenue</p>
            <h2>${kpiData.revenue.toLocaleString()}</h2>
            <span className="positive">+12% vs last week</span>
          </div>
          <div className="kpi-card">
            <p>Orders</p>
            <h2>{kpiData.orders}</h2>
            <span>New: 12 today</span>
          </div>
          <div className="kpi-card">
            <p>Customers</p>
            <h2>{kpiData.customers}</h2>
            <span>Returning: 64%</span>
          </div>
          <div className="kpi-card">
            <p>Conversion</p>
            <h2>{kpiData.conversion}%</h2>
            <span>Avg session 3m 12s</span>
          </div>
        </section>

        <section className="charts">
          <div className="chart-card">
            <h3>Sales (last 7 days)</h3>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={salesData}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value: any) => `$${value}`} />
                <Area type="monotone" dataKey="sales" stroke="#6366F1" fillOpacity={1} fill="url(#colorSales)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-card">
            <h3>Orders overview</h3>
            <BarChart width={300} height={150} data={salesData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="sales" fill="#82ca9d" />
            </BarChart>
          </div>
        </section>

        <section className="activity-stock">
          <div className="activity">
            <h4>Recent activity</h4>
            <ul>
              {activities.map((a) => (
                <li key={a.id}><span>{a.text}</span><small>{a.time}</small></li>
              ))}
            </ul>
          </div>
          <div className="stock">
            <h4>Low stock</h4>
            <ul>
              {products.filter((p) => p.stock < 15).map((p) => (
                <li key={p.id}><span>{p.name}</span><small>{p.stock} left</small></li>
              ))}
            </ul>
          </div>
        </section>

        <section className="orders-table">
          <h3>Recent orders</h3>
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>{o.id}</td>
                  <td>{o.customer}</td>
                  <td>{o.date}</td>
                  <td>${o.total.toFixed(2)}</td>
                  <td className={`status ${o.status.toLowerCase()}`}>{o.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <footer className="footer">Demo data • Built with React + TypeScript</footer>
      </main>
    </div>
  );
}
