export function projectVoltage(project) {
  if (project.voltageStatus === 'unconfirmed' && project.voltageNote) return 'Уточняется';
  if (typeof project.voltageClass !== 'string' || !project.voltageClass.trim()) {
    throw new Error(`Missing voltage class for project ${project.id}: ${project.title}`);
  }
  return `${project.voltageClass} кВ`;
}

export function projectTitle(project) {
  if (!/^(ПС|КТП)\s/.test(project.title)) return project.title;
  if (project.voltageStatus === 'unconfirmed' || project.voltageScope === 'equipment') return project.title;
  const primaryVoltage = projectVoltage(project).match(/^\d+(?:[.,]\d+)?/)[0];
  return project.title.replace(/^(ПС|КТП)\s+/, (_, prefix) => `${prefix} ${primaryVoltage}\u00a0кВ `);
}
