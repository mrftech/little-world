import * as SliderPrimitive from '@radix-ui/react-slider'

export function Slider({
  id,
  value,
  min = 0,
  max = 100,
  step = 1,
  onValueChange,
  labelledBy,
  describedBy,
}: {
  id: string
  value: number
  min?: number
  max?: number
  step?: number
  onValueChange: (value: number) => void
  labelledBy: string
  describedBy?: string
}) {
  return (
    <SliderPrimitive.Root
      data-ui="slider"
      className="ui-slider"
      value={[value]}
      min={min}
      max={max}
      step={step}
      onValueChange={([next]) => onValueChange(next)}
    >
      <SliderPrimitive.Track className="ui-slider-track">
        <SliderPrimitive.Range className="ui-slider-range" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        id={id}
        className="ui-slider-thumb"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-valuetext={`${value}%`}
      />
    </SliderPrimitive.Root>
  )
}
