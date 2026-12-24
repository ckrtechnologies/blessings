import SearchSelect from '../web/SearchSelect/SearchSelect';

export default function SearchableSelectCompat({
  allLabel,
  options = [],
  placeholder,
  ...rest
}) {
  const mergedOptions = allLabel
    ? [{ value: '', label: allLabel }, ...options]
    : options;

  return (
    <SearchSelect
      options={mergedOptions}
      placeholder={placeholder || allLabel || 'Select…'}
      {...rest}
    />
  );
}
