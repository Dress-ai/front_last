import React from 'react'
import type { SelectChangeEvent } from '@mui/material'
import {
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    TextField,
    Chip,
    Box,
} from '@mui/material'

interface OutfitFiltersProps {
    occasion: string[]
    style: string
    weather: string
    colors: string[]
    notes: string
    onOccasionChange: (value: string[]) => void
    onStyleChange: (value: string) => void
    onWeatherChange: (value: string) => void
    onColorsChange: (value: string[]) => void
    onNotesChange: (value: string) => void
}

const OCCASIONS = ['прогулка', 'работа', 'свидание', 'вечеринка', 'спорт', 'путешествия']
const STYLES = ['casual', 'formal', 'sporty', 'elegant', 'street']
const WEATHERS = ['sunny', 'rainy', 'cold', 'hot', 'windy']
const COLORS = ['red', 'blue', 'green', 'black', 'white', 'yellow', 'pink', 'purple', 'orange', 'brown']

export const OutfitFilters: React.FC<OutfitFiltersProps> = ({
    occasion,
    style,
    weather,
    colors,
    notes,
    onOccasionChange,
    onStyleChange,
    onWeatherChange,
    onColorsChange,
    onNotesChange,
}) => {
    const handleOccasionChange = (event: SelectChangeEvent<string[]>) => {
        const value = event.target.value
        onOccasionChange(typeof value === 'string' ? value.split(',') : value)
    }

    const handleColorsChange = (event: SelectChangeEvent<string[]>) => {
        const value = event.target.value
        onColorsChange(typeof value === 'string' ? value.split(',') : value)
    }

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {/* Occasion */}
            <FormControl fullWidth>
                <InputLabel>Повод</InputLabel>
                <Select
                    multiple
                    value={occasion}
                    onChange={handleOccasionChange}
                    renderValue={(selected) => (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                            {selected.map((value) => (
                                <Chip key={value} label={value} size="small" />
                            ))}
                        </Box>
                    )}
                >
                    {OCCASIONS.map((occ) => (
                        <MenuItem key={occ} value={occ}>
                            {occ}
                        </MenuItem>
                    ))}
                </Select>
            </FormControl>

            {/* Style */}
            <FormControl fullWidth>
                <InputLabel>Стиль</InputLabel>
                <Select value={style} onChange={(e) => onStyleChange(e.target.value)}>
                    <MenuItem value="">Любой</MenuItem>
                    {STYLES.map((s) => (
                        <MenuItem key={s} value={s}>
                            {s}
                        </MenuItem>
                    ))}
                </Select>
            </FormControl>

            {/* Weather */}
            <FormControl fullWidth>
                <InputLabel>Погода</InputLabel>
                <Select value={weather} onChange={(e) => onWeatherChange(e.target.value)}>
                    <MenuItem value="">Любая</MenuItem>
                    {WEATHERS.map((w) => (
                        <MenuItem key={w} value={w}>
                            {w}
                        </MenuItem>
                    ))}
                </Select>
            </FormControl>

            {/* Colors */}
            <FormControl fullWidth>
                <InputLabel>Цвета</InputLabel>
                <Select
                    multiple
                    value={colors}
                    onChange={handleColorsChange}
                    renderValue={(selected) => (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                            {selected.map((value) => (
                                <Chip key={value} label={value} size="small" />
                            ))}
                        </Box>
                    )}
                >
                    {COLORS.map((color) => (
                        <MenuItem key={color} value={color}>
                            {color}
                        </MenuItem>
                    ))}
                </Select>
            </FormControl>

            {/* Notes */}
            <TextField
                fullWidth
                label="Заметки"
                multiline
                rows={3}
                value={notes}
                onChange={(e) => onNotesChange(e.target.value)}
                placeholder="Дополнительные пожелания..."
            />
        </Box>
    )
}
