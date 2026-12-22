import { useEffect, useRef, useState } from 'react'
import { Check } from '../common'
import ElicitationNavigation from './ElicitationNavigation'
import { getFieldOptions } from './requestModel'
import './ConversationalChoices.css'

function ChoiceField({ scenario, fieldKey, field, value, error, descriptionId, onChange }) {
  const options = getFieldOptions(scenario, fieldKey)
  const allowCustom = field.type === 'string' && !field.enum
  const [customSelected, setCustomSelected] = useState(false)
  const customInput = useRef(null)
  const usingCustom = allowCustom && (customSelected || (!!value && !options.includes(value)))
  const id = `${scenario.id}-${fieldKey}`
  const name = `${id}-choices`
  const selectCustom = () => {
    if (!usingCustom) onChange('')
    setCustomSelected(true)
    customInput.current?.focus()
  }

  return (
    <div className="conversational-options">
      {options.map((option, index) => (
        <label className={`conversational-option ${value === option && !usingCustom ? 'is-selected' : ''}`} key={option}>
          <input
            id={index === 0 ? id : `${id}-${index}`}
            className="elicitation-sr-only"
            type="radio"
            name={name}
            value={option}
            checked={value === option && !usingCustom}
            required={scenario.schema.required.includes(fieldKey)}
            onChange={() => { setCustomSelected(false); onChange(option) }}
          />
          <span className="conversational-letter" aria-hidden="true">{String.fromCharCode(65 + index)}</span>
          <span className="conversational-option-text">{option}{field.default === option && <span className="conversational-recommended"> (Recommended)</span>}</span>
          <Check size={14} />
        </label>
      ))}
      {allowCustom && (
        <div className={`conversational-option conversational-custom ${usingCustom ? 'is-selected' : ''}`}>
          <label className="conversational-custom-select">
            <input className="elicitation-sr-only" type="radio" name={name} checked={usingCustom} onChange={selectCustom} aria-label={`Use a custom ${field.title.toLowerCase()} name`} />
            <span className="conversational-letter" aria-hidden="true">{String.fromCharCode(65 + options.length)}</span>
          </label>
          <input
            ref={customInput}
            id={`${id}-custom`}
            className="conversational-custom-input"
            type="text"
            tabIndex={usingCustom ? 0 : -1}
            aria-label={`Custom ${field.title.toLowerCase()} name`}
            required={usingCustom && scenario.schema.required.includes(fieldKey)}
            aria-invalid={!!error}
            aria-describedby={descriptionId}
            placeholder={`Or type a ${field.title.toLowerCase()} name...`}
            value={usingCustom ? value : ''}
            onFocus={selectCustom}
            onChange={event => { setCustomSelected(true); onChange(event.target.value) }}
          />
        </div>
      )}
    </div>
  )
}

export default function ConversationalChoices({ scenario, request, dispatch, busy, onExpand, expanded, sequence, onPreviousRequest }) {
  const firstQuestionRef = useRef(null)
  const action = type => dispatch({ id: scenario.id, type })

  useEffect(() => {
    firstQuestionRef.current?.focus({ preventScroll: true })
  }, [])

  const submit = event => {
    event.preventDefault()
    if (busy) return
    action('submit')
  }

  return (
    <form className="conversational-form" noValidate onSubmit={submit}>
      {Object.entries(scenario.schema.properties).map(([fieldKey, field], index) => {
        const id = `${scenario.id}-${fieldKey}`
        const error = request.errors[fieldKey]
        const descriptionId = [field.description && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
        return (
          <div className="conversational-question" key={fieldKey}>
            <fieldset
              ref={index === 0 ? firstQuestionRef : undefined}
              disabled={busy}
              tabIndex={-1}
              aria-describedby={descriptionId}
              aria-invalid={!!error}
            >
              <legend>{field.title} {scenario.schema.required.includes(fieldKey) && <span className="elicitation-required">*</span>}</legend>
              <ChoiceField
                scenario={scenario}
                fieldKey={fieldKey}
                field={field}
                value={request.values[fieldKey] || ''}
                error={error}
                descriptionId={descriptionId}
                onChange={value => dispatch({ id: scenario.id, type: 'edit', key: fieldKey, value })}
              />
            </fieldset>
            {field.description && <p className="elicitation-help" id={`${id}-help`}>{field.description}</p>}
            {error && <p className="elicitation-field-error" id={`${id}-error`} role="alert">{error}</p>}
          </div>
        )
      })}
      <div className="elicitation-controls">
        {sequence ? <ElicitationNavigation
          index={sequence.index}
          total={sequence.total}
          busy={busy}
          onBack={onPreviousRequest}
          onDecline={() => action('decline')}
          onExpand={onExpand}
          expanded={expanded}
          notice={scenario.nextRequestId ? 'Next submits this answer.' : undefined}
        /> : (
          <div className="elicitation-actions">
            <button type="button" className="elicitation-secondary" disabled={busy} onClick={() => action('decline')}>Decline</button>
            <button type="submit" className="elicitation-primary" disabled={busy}>{busy ? 'Submitting...' : 'Submit'}</button>
            {onExpand && <button className="elicitation-link" type="button" disabled={busy} onClick={onExpand}>{expanded ? 'Collapse form' : 'Expand form'}</button>}
          </div>
        )}
      </div>
    </form>
  )
}
