export default function StatCard({
  title,
  value,
  color,
  icon
}) {
  return (
    <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 hover:border-cyan-500 transition">
      <div className="flex justify-between items-center">
        <h2 className="text-gray-400">{title}</h2>

        <div className="text-gray-300">
          {icon}
        </div>
      </div>

      <p className={`text-5xl font-bold mt-4 ${color}`}>
        {value}
      </p>
    </div>
  );
}