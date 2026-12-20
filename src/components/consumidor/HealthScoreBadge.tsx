interface Props {
  score: number;
  size?: "sm" | "md" | "lg";
}

const HealthScoreBadge = ({ score, size = "md" }: Props) => {
  const color = score >= 70 ? "text-green-500" : score >= 40 ? "text-yellow-500" : "text-red-500";
  const bg = score >= 70 ? "bg-green-500/10" : score >= 40 ? "bg-yellow-500/10" : "bg-red-500/10";
  const sizeClass = size === "sm" ? "text-lg w-10 h-10" : size === "lg" ? "text-4xl w-20 h-20" : "text-2xl w-14 h-14";

  return (
    <div className={`${sizeClass} ${bg} ${color} rounded-full flex items-center justify-center font-bold mx-auto`}>
      {score}
    </div>
  );
};

export default HealthScoreBadge;
