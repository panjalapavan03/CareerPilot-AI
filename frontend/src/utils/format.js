export function buildJobPlatformLinks(role, company, location) {
  const cleanRole = (role || "Software Developer").trim();
  const cleanCompany = (company || "").trim();
  const cleanLocation = (location || "").trim();
  const query = [cleanRole, cleanCompany].filter(Boolean).join(" ");
  const encodedQuery = encodeURIComponent(query);
  const encodedLoc = encodeURIComponent(cleanLocation);
  const slugQuery = query
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const slugLoc = cleanLocation
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return [
    {
      name: "LinkedIn",
      color: "bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100",
      url: `https://www.linkedin.com/jobs/search/?keywords=${encodedQuery}${
        cleanLocation ? `&location=${encodedLoc}` : ""
      }`,
      desc: "Search & apply on LinkedIn Jobs",
    },
    {
      name: "Naukri",
      color: "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100",
      url: slugLoc
        ? `https://www.naukri.com/${slugQuery}-jobs-in-${slugLoc}`
        : `https://www.naukri.com/${slugQuery}-jobs`,
      desc: "Explore matching jobs on Naukri.com",
    },
    {
      name: "Internshala",
      color: "bg-cyan-50 text-cyan-700 border-cyan-200 hover:bg-cyan-100",
      url: `https://internshala.com/internships/keywords-${encodedQuery}/`,
      desc: "Internships & fresher roles on Internshala",
    },
    {
      name: "Unstop",
      color: "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100",
      url: `https://unstop.com/jobs?searchTerm=${encodedQuery}`,
      desc: "Jobs, internships & hiring challenges",
    },
    {
      name: "Indeed",
      color: "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100",
      url: `https://in.indeed.com/jobs?q=${encodedQuery}${
        cleanLocation ? `&l=${encodedLoc}` : ""
      }`,
      desc: "Browse listings on Indeed India",
    },
    {
      name: "Wellfound",
      color: "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100",
      url: `https://wellfound.com/jobs?q=${encodedQuery}`,
      desc: "Startup roles on Wellfound (AngelList)",
    },
  ];
}

export function formatFileSize(bytes) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
