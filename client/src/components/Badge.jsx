import { SEVERITY_LABEL, STATUS_LABEL } from '../utils/constants';

export default function Badge({ value }) {
  const label = STATUS_LABEL[value] || SEVERITY_LABEL[value] || value;
  return <span className={`badge badge-${value}`}>{label}</span>;
}
