"use client";

interface MealRow {
  name: string;
  calories: number;
  protein: string;
  highlight?: boolean;
}

interface TopMealsTableProps {
  title: string;
  meals: MealRow[];
}

export default function TopMealsTable({ title, meals }: TopMealsTableProps) {
  return (
    <div className="data-table-card">
      <div style={{ fontSize: "14px", fontWeight: 700, marginBottom: "10px" }}>
        {title}
      </div>
      <table>
        <thead>
          <tr>
            <th>Meal</th>
            <th>Calories</th>
            <th>Protein</th>
          </tr>
        </thead>
        <tbody>
          {meals.length === 0 ? (
            <tr>
              <td colSpan={3} style={{ textAlign: "center", color: "var(--text-dim)", padding: "16px" }}>
                No meals logged today
              </td>
            </tr>
          ) : (
            meals.map((meal, i) => (
              <tr key={i}>
                <td style={{ fontWeight: 600, color: "var(--text)" }}>{meal.name}</td>
                <td className={meal.highlight ? "danger-val" : ""}>{meal.calories} kcal</td>
                <td className="highlight-val">{meal.protein}g</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
