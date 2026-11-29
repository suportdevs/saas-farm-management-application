'use client';

import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  CATALOG,
  catalogPath,
  catalogSchemas,
  fieldOf,
  formColumns,
  STATUS_OPTIONS,
  type CatalogColumn,
  type CatalogResource,
  type CatalogRow,
} from '@kit/shared';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { SearchSelect } from '@/components/ui/search-select';
import { Textarea } from '@/components/ui/textarea';
import { api, errorMessage } from '@/lib/api';
import { handleFormError } from '@/lib/form';
import { useFarm } from '@/modules/farms/context';
import { useColumnShown } from '../use-column-shown';
import { imageUrl, rowValue } from '../files';
import { CatalogSelect } from './catalog-select';
import { ImageField, type ImageChange } from './image-field';
import { useT } from '@/i18n/provider';

type Values = Record<string, string>;

const HEX = /^#[0-9a-f]{6}$/i;

/** Today as YYYY-MM-DD in the browser's time zone. */
const today = () => new Date().toLocaleDateString('en-CA');

function defaultValue(c: CatalogColumn, row: CatalogRow | null) {
  if (row) return rowValue(row, fieldOf(c));
  if (c.defaultValue === 'today') return today();
  return c.defaultValue ?? (c.input === 'status' ? '1' : '');
}

/** Create (row = null) or edit a catalog row in a modal. */
export function CatalogFormDialog({
  resource,
  row,
  onClose,
  onSaved,
}: {
  resource: CatalogResource;
  row: CatalogRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { farm } = useFarm();
  const t = useT();
  const { image: hasImage } = CATALOG[resource];
  const label = t(CATALOG[resource].label);
  // Read-only columns (e.g. a batch's animal counts) are worked out by the API.
  const columns = formColumns(resource);
  const isShown = useColumnShown();
  const path = `/farms/${farm.slug}/${catalogPath(resource)}`;
  const currentImage = row && hasImage ? imageUrl(farm.slug, resource, row) : null;
  const [image, setImage] = useState<ImageChange>({ type: 'keep' });
  const {
    control,
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(catalogSchemas[resource] as never),
    defaultValues: Object.fromEntries(columns.map((c) => [fieldOf(c), defaultValue(c, row)])),
  });

  const onSubmit = handleSubmit(async (values) => {
    let key = row?.key;
    try {
      if (row) await api.put(`${path}/${row.key}`, values);
      else key = (await api.post<{ key: string }>(path, values)).key;
    } catch (err) {
      return handleFormError(err, setError);
    }
    // The image is uploaded separately, once the row exists.
    try {
      if (image.type === 'set') await api.upload(`${path}/${key}/image`, image.file);
      if (image.type === 'remove') await api.delete(`${path}/${key}/image`);
      toast.success(row ? t('{item} updated', { item: label }) : t('{item} added', { item: label }));
    } catch (err) {
      toast.error(t("{item} saved, but the image wasn't: {error}", { item: label, error: errorMessage(err) }));
    }
    onSaved();
  });

  /** Columns whose choices depend on `c` (e.g. product on category). */
  const dependents = (c: CatalogColumn) => columns.filter((d) => d.dependsOn === c.csv);
  const parentOf = (c: CatalogColumn) => columns.find((p) => p.csv === c.dependsOn);

  const input = (c: CatalogColumn) => {
    const name = fieldOf(c);
    const id = `catalog-${name}`;
    const invalid = !!errors[name];
    if (c.ref) {
      const ref = c.ref;
      const parent = parentOf(c);
      return (
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <CatalogSelect
              id={id}
              resource={ref}
              value={field.value ?? ''}
              onChange={(value) => {
                field.onChange(value);
                // A new parent invalidates the dependent choice.
                for (const d of dependents(c)) setValue(fieldOf(d), '');
              }}
              filters={{ ...c.refFilters, ...(parent && { [parent.csv]: watch(fieldOf(parent)) }) }}
              initialLabel={row ? rowValue(row, c.key) : undefined}
              clearable={!c.required}
              invalid={invalid}
            />
          )}
        />
      );
    }
    if (c.input === 'status' || c.input === 'select') {
      return (
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <SearchSelect
              id={id}
              options={(c.input === 'select' ? c.options! : STATUS_OPTIONS).map((o) => ({ ...o, label: t(o.label) }))}
              clearable={c.input === 'select' && !c.required}
              value={field.value ?? ''}
              onChange={field.onChange}
              invalid={invalid}
            />
          )}
        />
      );
    }
    if (c.input === 'date') return <Input id={id} type="date" aria-invalid={invalid} {...register(name)} />;
    if (c.input === 'textarea')
      return <Textarea id={id} rows={3} aria-invalid={invalid} {...register(name)} />;
    if (c.input === 'number') {
      return (
        <Input
          id={id}
          type="number"
          min={0}
          step="any"
          inputMode="decimal"
          aria-invalid={invalid}
          {...register(name)}
        />
      );
    }
    if (c.input === 'color') {
      const value = watch(name);
      return (
        <div className="flex gap-2">
          <Input id={id} placeholder="#DC2626" aria-invalid={invalid} {...register(name)} />
          <input
            type="color"
            aria-label={t('Pick a color')}
            value={HEX.test(value) ? value : '#000000'}
            onChange={(e) => setValue(name, e.target.value.toUpperCase(), { shouldDirty: true })}
            className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-input bg-card p-1"
          />
        </div>
      );
    }
    return <Input id={id} aria-invalid={invalid} {...register(name)} />;
  };

  // Long forms (e.g. animals) get a wider modal with two columns.
  const wide = columns.length > 8;

  const fieldLabel = (c: CatalogColumn) =>
    c.required || c.input === 'status' || c.virtual || c.defaultValue ? t(c.label) : t('{field} (optional)', { field: t(c.label) });

  return (
    <Dialog
      open
      onClose={onClose}
      className={wide ? 'max-w-3xl' : undefined}
      title={row ? t('Edit {item}', { item: label.toLowerCase() }) : t('Add {item}', { item: label.toLowerCase() })}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button type="submit" form="catalog-form" loading={isSubmitting}>
            {row ? t('Save changes') : t('Add {item}', { item: label.toLowerCase() })}
          </Button>
        </>
      }
    >
      <form
        id="catalog-form"
        onSubmit={onSubmit}
        className={wide ? 'grid gap-4 sm:grid-cols-2' : 'space-y-4'}
        noValidate
      >
        {hasImage && (
          <div className={wide ? 'sm:col-span-2' : undefined}>
            <ImageField currentUrl={currentImage} onChange={setImage} />
          </div>
        )}
        {/* Links to a switched-off module are hidden; their saved values stay in the form. */}
        {columns.filter(isShown).map((c) => (
          <Field
            key={c.key}
            id={`catalog-${fieldOf(c)}`}
            label={fieldLabel(c)}
            hint={
              c.hint ? t(c.hint) : c.virtual ? t('Narrows the {items} list', { items: t(dependents(c)[0]?.label ?? '').toLowerCase() }) : undefined
            }
            error={errors[fieldOf(c)]?.message && t(errors[fieldOf(c)]!.message!)}
            className={wide && c.input === 'textarea' ? 'sm:col-span-2' : undefined}
          >
            {input(c)}
          </Field>
        ))}
        {errors.root && (
          <p className="text-sm text-destructive sm:col-span-2" role="alert">
            {errors.root.message}
          </p>
        )}
      </form>
    </Dialog>
  );
}
