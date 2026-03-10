import React from 'react'
import { Card, CardContent, CardActions, Button, Typography, Box, Chip } from '@mui/material'
import { Favorite, ThumbDown, Save } from '@mui/icons-material'

interface OutfitCardProps {
    outfit: {
        name: string
        description?: string
        items: Array<{ name: string; category: string }>
        occasion?: string
    }
    index: number
    onSave: (index: number) => void
    onLike: (index: number) => void
    onDislike: (index: number) => void
}

export const OutfitCard: React.FC<OutfitCardProps> = ({
    outfit,
    index,
    onSave,
    onLike,
    onDislike,
}) => {
    return (
        <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <CardContent sx={{ flexGrow: 1 }}>
                <Typography variant="h6" gutterBottom>
                    {outfit.name}
                </Typography>

                {outfit.description && (
                    <Typography variant="body2" color="text.secondary" paragraph>
                        {outfit.description}
                    </Typography>
                )}

                {outfit.occasion && (
                    <Chip label={outfit.occasion} size="small" sx={{ mb: 1 }} />
                )}

                <Typography variant="subtitle2" gutterBottom sx={{ mt: 2 }}>
                    Вещи ({outfit.items.length}):
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                    {outfit.items.map((item, idx) => (
                        <Typography key={idx} variant="body2">
                            • {item.name} ({item.category})
                        </Typography>
                    ))}
                </Box>
            </CardContent>

            <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                        size="small"
                        startIcon={<Favorite />}
                        onClick={() => onLike(index)}
                        color="success"
                    >
                        Нравится
                    </Button>
                    <Button
                        size="small"
                        startIcon={<ThumbDown />}
                        onClick={() => onDislike(index)}
                        color="error"
                    >
                        Не нравится
                    </Button>
                </Box>
                <Button
                    size="small"
                    variant="contained"
                    startIcon={<Save />}
                    onClick={() => onSave(index)}
                >
                    Сохранить
                </Button>
            </CardActions>
        </Card>
    )
}
