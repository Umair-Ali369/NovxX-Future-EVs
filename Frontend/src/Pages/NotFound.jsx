import { Link } from "react-router-dom";

const NotFound = () => {
  return (
    <div className="min-h-screen bg-[#091413] flex flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="text-[#44ACFF] font-bold text-7xl md:text-8xl tracking-tight">
        404
      </p>
      <h1 className="text-2xl md:text-3xl font-bold text-[#E8EDEC]">
        Page not found
      </h1>
      <p className="text-gray-500 max-w-sm">
        This road doesn't lead anywhere. The page you're looking for doesn't
        exist or was moved.
      </p>
      <div>
        <Link
          to="/"
          className="btn-press px-6 py-3 rounded-lg bg-[#44ACFF] text-[#091413] font-semibold hover:bg-[#5FB8FF] transition-colors"
        >
          Back to Home
        </Link>
        <Link
          to="/dashboard"
          className="btn-press px-6 py-3 rounded-lg border border-white/15 text-[#E8EDEC] font-semibold hover:bg-white/5 transition-colors"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
