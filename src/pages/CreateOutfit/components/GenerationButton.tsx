import React from 'react'
import { Button, Box, Typography } from '@mui/material'
import { AutoAwesome, Stop } from '@mui/icons-material'

interface GenerationButtonProps {
    loading: boolean
    elapsedTime: number
    onGenerate: () => void
    onStop: () => void
}

const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
}

export const GenerationButton: React.FC<GenerationButtonProps> = ({
    loading,
    elapsedTime,
    onGenerate,
    onStop,
}) => {
    if (loading) {
        return (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, alignItems: 'center' }}>
                <Button
                    variant="contained"
                    color="error"
                    size="medium"
                    startIcon={<Stop />}
                    onClick={onStop}
                    fullWidth
                >
                    Остановить генерацию
                </Button>
                <Typography variant="body2" color="text.secondary">
                    Генерация: {formatTime(elapsedTime)}
                </Typography>
            </Box>
        )
    }

    return (
        <Button
            variant="contained"
            color="primary"
            size="medium"
            startIcon={<AutoAwesome />}
            onClick={onGenerate}
            fullWidth
        >
            Сгенерировать образ
        </Button>
    )
}
